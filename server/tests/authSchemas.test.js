const test = require('node:test');
const assert = require('node:assert/strict');
const { registerSchema, loginSchema } = require('../utils/authSchemas');

test('registerSchema accepts valid input and normalizes email', () => {
  const result = registerSchema.safeParse({
    name: '  Aarav Sharma ',
    email: ' AARAV@EXAMPLE.COM ',
    password: 'StrongPassword123',
  });

  assert.equal(result.success, true);
  assert.equal(result.data.name, 'Aarav Sharma');
  assert.equal(result.data.email, 'aarav@example.com');
});

test('registerSchema rejects short password', () => {
  const result = registerSchema.safeParse({
    name: 'Aarav',
    email: 'aarav@example.com',
    password: '123',
  });

  assert.equal(result.success, false);
});

test('loginSchema rejects invalid email', () => {
  const result = loginSchema.safeParse({
    email: 'not-an-email',
    password: 'StrongPassword123',
  });

  assert.equal(result.success, false);
});
