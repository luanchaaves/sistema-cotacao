import { middleware } from './src/middleware';
import { NextRequest } from 'next/server';
import { prisma } from './src/lib/prisma';
import { ensureDatabaseSeeded } from './src/lib/seed';
import { runDecommissionMigration } from './scripts/decommission_admin_users';
import fs from 'fs';
import path from 'path';

async function runRegressionSuite() {
  console.log('🛡️  ROBOLED SHIELD — REGRESSION & SECURITY AUDIT SUITE (v2.1.1-shield)\n');
  let passed = 0;
  let failed = 0;

  function assert(condition: boolean, msg: string) {
    if (condition) {
      console.log(`  ✅ PASS: ${msg}`);
      passed++;
    } else {
      console.error(`  ❌ FAIL: ${msg}`);
      failed++;
    }
  }

  // =========================================================================
  // SUITE 1: Edge Middleware Interception & 404 Routing Hardening
  // =========================================================================
  console.log('--- SUITE 1: Edge Middleware 404 Interception for Legacy Admin Routes ---');

  const legacyPaths = [
    '/admin',
    '/admin/login',
    '/admin/agenda',
    '/admin/combos',
    '/admin/configuracoes',
    '/admin/orcamentos',
    '/admin/pedagios',
    '/admin/personagens',
    '/admin/servicos',
    '/api/admin/auth/login',
    '/api/admin/auth/me',
    '/api/admin/auth/logout',
    '/api/admin/auth/change-credentials',
    '/api/admin/quotes',
    '/api/admin/settings',
    '/api/admin/stats',
    '/api/admin/sync-offline-quotes',
    '/api/admin/tolls',
    '/api/admin/services',
    '/api/admin/characters',
    '/api/admin/agenda',
    '/api/admin/agenda/test-contract',
    '/api/admin/agenda/test-gcal',
  ];

  for (const p of legacyPaths) {
    const req = new NextRequest(`https://cotacao.roboledpartner.com.br${p}`);
    const res = await middleware(req);
    assert(res.status === 404, `Rota descontinuada "${p}" interceptada e responde com HTTP 404 Not Found`);
    assert(!res.headers.has('x-roboled-shield'), `Header interno de segurança X-RoboLed-Shield ausente em resposta pública na rota "${p}"`);
  }

  // Validação de que rotas públicas NÃO são bloqueadas pelo middleware
  const publicPaths = ['/', '/api/health', '/api/public/data', '/api/public/quotes', '/orcamento/RLP-2026-001'];
  for (const p of publicPaths) {
    const req = new NextRequest(`https://cotacao.roboledpartner.com.br${p}`);
    const res = await middleware(req);
    assert(res.status === 200, `Rota pública legítima "${p}" permitida pelo middleware (pass-through)`);
  }

  // =========================================================================
  // SUITE 2: Filesystem Absence of Legacy Admin Components
  // =========================================================================
  console.log('\n--- SUITE 2: Decommissioned Directory & File Verification ---');

  const adminDir = path.join(__dirname, 'src', 'app', 'admin');
  assert(!fs.existsSync(adminDir), 'Diretório src/app/admin completamente removido do repositório');

  const apiAdminDir = path.join(__dirname, 'src', 'app', 'api', 'admin');
  assert(!fs.existsSync(apiAdminDir), 'Diretório src/app/api/admin completamente removido do repositório');

  const authLib = path.join(__dirname, 'src', 'lib', 'auth.ts');
  assert(!fs.existsSync(authLib), 'Arquivo legado src/lib/auth.ts completamente removido');

  // =========================================================================
  // SUITE 3: Static Bundle & Source Code Secret Scan
  // =========================================================================
  console.log('\n--- SUITE 3: Zero Default Credentials & Fallback Keys in Source Tree ---');

  function scanDirForPatterns(dir: string, patterns: string[]): { file: string; pattern: string }[] {
    const findings: { file: string; pattern: string }[] = [];
    const entries = fs.readdirSync(dir, { withFileTypes: true });
    for (const entry of entries) {
      const fullPath = path.join(dir, entry.name);
      if (entry.isDirectory()) {
        if (!['node_modules', '.git', '.next'].includes(entry.name)) {
          findings.push(...scanDirForPatterns(fullPath, patterns));
        }
      } else if (/\.(ts|tsx|js|jsx|json|md|yml|yaml)$/i.test(entry.name)) {
        // Ignorar o próprio arquivo de teste de regressão
        if (entry.name === 'test-admin-decommission-regression.ts') continue;
        const content = fs.readFileSync(fullPath, 'utf8');
        for (const pattern of patterns) {
          if (content.includes(pattern)) {
            findings.push({ file: fullPath, pattern });
          }
        }
      }
    }
    return findings;
  }

  const forbiddenStrings = [
    'admin123',
    'Acesso Padrão',
    'roboled-partner-secret-super-secure-key',
  ];

  const leaks = scanDirForPatterns(path.join(__dirname, 'src'), forbiddenStrings);
  assert(leaks.length === 0, `Nenhuma ocorrência de credenciais default encontrada em src/ (leaks: ${leaks.length})`);

  // Scan docker-compose.yml
  const dockerComposeContent = fs.readFileSync(path.join(__dirname, 'docker-compose.yml'), 'utf8');
  assert(!dockerComposeContent.includes('roboled-partner-secret-super-secure-key'), 'docker-compose.yml não contém fallback de segredo JWT');

  // =========================================================================
  // SUITE 4: Database Immunity & Controlled Migration Decommissioning
  // =========================================================================
  console.log('\n--- SUITE 4: Database Seed Cleansing & Controlled Account Invalidation ---');

  // 1. Controlled idempotent migration runs safely with backup and integrity checks
  await runDecommissionMigration();

  // 2. Safe seed execution ensures business defaults without touching AdminUser
  await ensureDatabaseSeeded();

  const adminCount = await prisma.adminUser.count();
  assert(adminCount === 0, `Tabela AdminUser expurgada (adminCount = ${adminCount}, esperado 0)`);

  const demoUser = await prisma.adminUser.findUnique({
    where: { email: 'admin@roboledpartner.com.br' },
  });
  assert(demoUser === null, 'Conta demonstrativa "admin@roboledpartner.com.br" inexistente no banco');

  // =========================================================================
  // SUITE 5: Public Quotation Architecture Integrity
  // =========================================================================
  console.log('\n--- SUITE 5: Public Quotation Flow & Resilience Preservation ---');

  // 1. Settings disponíveis para o fluxo público
  const setting = await prisma.setting.findUnique({ where: { id: 'default' } });
  assert(setting !== null, 'Configuração default da empresa disponível');
  assert(setting?.whatsappPhone === '5511919973647', 'Telefone WhatsApp público intacto');

  // 2. Criação de cotação pública válida
  const testQuoteCode = `HOTFIX-TEST-${Date.now()}`;
  const createdQuote = await prisma.quote.create({
    data: {
      code: testQuoteCode,
      clientName: 'Cliente Homologação Hotfix',
      clientWhatsapp: '11988887777',
      clientEmail: 'cliente@teste.com',
      eventType: 'Casamento',
      eventDate: '2027-01-15',
      eventTime: '20:00',
      addressFull: 'Rua das Flores, 123 - São Paulo/SP',
      distanceOneWayKm: 15.0,
      distanceTotalKm: 30.0,
      durationHours: 1.0,
      fuelCost: 21.0,
      marginCost: 30.0,
      tollsCost: 0.0,
      calculatedShipping: 51.0,
      finalShipping: 51.0,
      servicesSubtotal: 1200.0,
      totalAmount: 1251.0,
      selectedServicesData: '[]',
      status: 'pending',
    },
  });
  assert(createdQuote.code === testQuoteCode, 'Cotação pública inserida com sucesso no banco de dados local');

  // Limpeza do teste
  await prisma.quote.delete({ where: { code: testQuoteCode } });
  assert(true, 'Registro temporário de homologação removido com sucesso');

  console.log(`\n======================================================================`);
  console.log(`🏁 RESULTADO: ${passed} testes passaram | ${failed} falhas`);
  console.log(`======================================================================\n`);

  await prisma.$disconnect();

  if (failed > 0) {
    process.exit(1);
  }
}

runRegressionSuite().catch((err) => {
  console.error('Erro fatal na suite de regressão:', err);
  process.exit(1);
});
