const { test } = require('node:test');
const assert = require('node:assert/strict');
const { readFileSync } = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

async function setup() {
  const accounts = new Map([
    ['source', {
      id: 'source',
      userId: '1',
      accountNumber: '10000000001',
      balance: 100.3,
      status: 'active',
    }],
    ['target', {
      id: 'target',
      userId: '1',
      accountNumber: '10000000002',
      balance: 25.1,
      status: 'active',
    }],
    ['blocked', {
      id: 'blocked',
      userId: '1',
      accountNumber: '10000000003',
      balance: 50,
      status: 'blocked',
    }],
  ]);
  const transactions = [];
  const requests = [];
  let nextTransactionId = 1;

  const context = vm.createContext({
    console,
    fetch: async (url, options = {}) => {
      const method = options.method || 'GET';
      requests.push({ url, method, body: options.body });

      const accountIdMatch = /^http:\/\/localhost:3000\/accounts\/([^?]+)$/.exec(url);
      if (accountIdMatch) {
        const accountId = decodeURIComponent(accountIdMatch[1]);
        const account = accounts.get(accountId);
        if (!account) return { ok: false, status: 404 };

        if (method === 'GET') {
          return { ok: true, status: 200, json: async () => ({ ...account }) };
        }
        if (method === 'PATCH') {
          Object.assign(account, JSON.parse(options.body));
          return { ok: true, status: 200, json: async () => ({ ...account }) };
        }
      }

      if (url === 'http://localhost:3000/transactions' && method === 'POST') {
        const transaction = {
          ...JSON.parse(options.body),
          id: String(nextTransactionId++),
        };
        transactions.push(transaction);
        return { ok: true, status: 201, json: async () => ({ ...transaction }) };
      }

      return { ok: false, status: 404 };
    },
  });

  const modules = new Map();
  async function load(filename) {
    filename = path.resolve(filename);
    if (modules.has(filename)) return modules.get(filename);

    const module = new vm.SourceTextModule(readFileSync(filename, 'utf8'), {
      context,
      identifier: filename,
    });
    modules.set(filename, module);
    await module.link((specifier, parent) =>
      load(path.resolve(path.dirname(parent.identifier), specifier))
    );
    return module;
  }

  async function use(filename) {
    const module = await load(filename);
    if (module.status !== 'evaluated') await module.evaluate();
    return module.namespace;
  }

  const operations = await use('src/services/operations.service.js');
  const withdrawal = await use('src/services/withdrawal.service.js');

  return { accounts, transactions, requests, operations, withdrawal };
}

function writeRequests(requests) {
  return requests.filter(({ method }) => method === 'PATCH' || method === 'POST');
}

test('rechaza transferencias desde o hacia cuentas bloqueadas sin modificar saldos', async () => {
  const { accounts, operations, requests } = await setup();

  const blockedSource = await operations.transferBetweenOwnAccounts({
    userId: '1',
    sourceAccountId: 'blocked',
    targetAccountId: 'target',
    amount: 10,
  });
  assert.equal(blockedSource.ok, false);
  assert.match(blockedSource.message, /congelada/i);

  const blockedTarget = await operations.transferBetweenOwnAccounts({
    userId: '1',
    sourceAccountId: 'source',
    targetAccountId: 'blocked',
    amount: 10,
  });
  assert.equal(blockedTarget.ok, false);
  assert.match(blockedTarget.message, /congelada/i);

  assert.equal(writeRequests(requests).length, 0);
  assert.equal(accounts.get('source').balance, 100.3);
  assert.equal(accounts.get('target').balance, 25.1);
});

test('rechaza montos inválidos en transferencias antes de actualizar cuentas', async () => {
  const { operations, requests } = await setup();

  for (const amount of [0, -1, NaN, Infinity, 'abc', '1.001', 1.001]) {
    const result = await operations.transferBetweenOwnAccounts({
      userId: '1',
      sourceAccountId: 'source',
      targetAccountId: 'target',
      amount,
    });
    assert.equal(result.ok, false, `Debió rechazar ${String(amount)}`);
  }

  assert.equal(writeRequests(requests).length, 0);
});

test('transfiere decimales exactos en centavos y registra ambos movimientos', async () => {
  const { accounts, operations, transactions } = await setup();

  const result = await operations.transferBetweenOwnAccounts({
    userId: '1',
    sourceAccountId: 'source',
    targetAccountId: 'target',
    amount: 0.1,
  });

  assert.equal(result.ok, true);
  assert.equal(accounts.get('source').balance, 100.2);
  assert.equal(accounts.get('target').balance, 25.2);
  assert.deepEqual(transactions.map(({ type, amount }) => ({ type, amount })), [
    { type: 'transfer_out', amount: 0.1 },
    { type: 'transfer_in', amount: 0.1 },
  ]);
});

test('rechaza retiro en cuenta bloqueada y no crea movimientos ni actualiza saldo', async () => {
  const { accounts, requests, withdrawal } = await setup();

  const result = await withdrawal.executeWithdrawal({
    accountId: 'blocked',
    userId: '1',
    rawAmount: 10,
  });

  assert.equal(result.ok, false);
  assert.match(result.message, /congelada/i);
  assert.equal(writeRequests(requests).length, 0);
  assert.equal(accounts.get('blocked').balance, 50);
});

test('rechaza montos inválidos en retiros antes de actualizar la cuenta', async () => {
  const { requests, withdrawal } = await setup();

  for (const rawAmount of [0, -1, NaN, Infinity, 'abc', '1.001', 1.001]) {
    const result = await withdrawal.executeWithdrawal({
      accountId: 'source',
      userId: '1',
      rawAmount,
    });
    assert.equal(result.ok, false, `Debió rechazar ${String(rawAmount)}`);
  }

  assert.equal(writeRequests(requests).length, 0);
});

test('procesa un retiro con centavos sin errores de punto flotante', async () => {
  const { accounts, transactions, withdrawal } = await setup();

  const result = await withdrawal.executeWithdrawal({
    accountId: 'source',
    userId: '1',
    rawAmount: 0.1,
  });

  assert.equal(result.ok, true);
  assert.equal(result.receipt.previousBalance, 100.3);
  assert.equal(result.receipt.newBalance, 100.2);
  assert.equal(accounts.get('source').balance, 100.2);
  assert.equal(transactions[0].amount, 0.1);
});
