import assert from 'node:assert';
import {
  calculateEqualSplit,
  validateExactSplit,
  calculateNetBalances,
  simplifyDebts,
} from './splitter';

// Test Case 1: Basic Equal Split & Simplification (Ali 9000, Sara 3000, Usman 0)
const members = ['ali', 'sara', 'usman'];
const exp1Splits = calculateEqualSplit(900000, members);
const exp2Splits = calculateEqualSplit(300000, members);
const balances1 = calculateNetBalances(
  members,
  [
    { paidBy: 'ali', amountPaisa: 900000, splits: exp1Splits },
    { paidBy: 'sara', amountPaisa: 300000, splits: exp2Splits },
  ],
  []
);
const payments1 = simplifyDebts(balances1);
assert.deepStrictEqual(payments1, [
  { from: 'usman', to: 'ali', amountPaisa: 400000 },
  { from: 'sara', to: 'ali', amountPaisa: 100000 },
]);

// Test Case 2: Uneven Remainder Rounding in Paisa (PKR 100 / 3)
const unevenSplits = calculateEqualSplit(10000, ['user_b', 'user_a', 'user_c']);
assert.deepStrictEqual(unevenSplits, [
  { userId: 'user_a', owedPaisa: 3334 },
  { userId: 'user_b', owedPaisa: 3333 },
  { userId: 'user_c', owedPaisa: 3333 },
]);

// Test Case 3: Exact Split Validation
assert.strictEqual(
  validateExactSplit(50000, [
    { userId: 'ali', owedPaisa: 30000 },
    { userId: 'sara', owedPaisa: 15000 },
  ]).valid,
  false
);
assert.strictEqual(
  validateExactSplit(50000, [
    { userId: 'ali', owedPaisa: 30000 },
    { userId: 'sara', owedPaisa: 20000 },
  ]).valid,
  true
);

// Test Case 4: Partial Settlement Updates Balances
const balances4 = calculateNetBalances(
  members,
  [
    { paidBy: 'ali', amountPaisa: 900000, splits: exp1Splits },
    { paidBy: 'sara', amountPaisa: 300000, splits: exp2Splits },
  ],
  [{ paidBy: 'usman', paidTo: 'ali', amountPaisa: 250000 }]
);
assert.deepStrictEqual(simplifyDebts(balances4), [
  { from: 'usman', to: 'ali', amountPaisa: 150000 },
  { from: 'sara', to: 'ali', amountPaisa: 100000 },
]);

// Test Case 5: Circular Debt Cancellation
const balances5 = calculateNetBalances(
  members,
  [
    { paidBy: 'ali', amountPaisa: 100000, splits: [{ userId: 'sara', owedPaisa: 100000 }] },
    { paidBy: 'sara', amountPaisa: 100000, splits: [{ userId: 'usman', owedPaisa: 100000 }] },
    { paidBy: 'usman', amountPaisa: 100000, splits: [{ userId: 'ali', owedPaisa: 100000 }] },
  ],
  []
);
assert.deepStrictEqual(simplifyDebts(balances5), []);

console.log('All 5 hand-calculated test cases passed!');