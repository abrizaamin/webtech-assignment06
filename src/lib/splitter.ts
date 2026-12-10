export interface SplitParticipant {
  userId: string;
  owedPaisa: number;
}

export interface ExpenseRecord {
  paidBy: string;
  amountPaisa: number;
  splits: SplitParticipant[];
}

export interface SettlementRecord {
  paidBy: string;
  paidTo: string;
  amountPaisa: number;
}

export interface SimplifiedPayment {
  from: string;
  to: string;
  amountPaisa: number;
}

// Convert PKR input (e.g., 100.50) to integer paisa (10050)
export function pkrToPaisa(pkr: number): number {
  return Math.round(pkr * 100);
}

// Format integer paisa to readable PKR string
export function formatPkr(paisa: number): string {
  const isNegative = paisa < 0;
  const absPkr = Math.abs(paisa) / 100;
  const formatted = absPkr.toLocaleString('en-PK', {
    minimumFractionDigits: absPkr % 1 === 0 ? 0 : 2,
    maximumFractionDigits: 2,
  });
  return `${isNegative ? '-' : ''}PKR ${formatted}`;
}

// 1. Equal Split with deterministic remainder distribution
export function calculateEqualSplit(
  totalPaisa: number,
  participantIds: string[]
): SplitParticipant[] {
  if (participantIds.length === 0) {
    throw new Error('At least one participant is required');
  }
  const sortedIds = [...participantIds].sort();
  const count = sortedIds.length;
  const baseShare = Math.floor(totalPaisa / count);
  const remainder = totalPaisa % count;

  return sortedIds.map((userId, index) => ({
    userId,
    owedPaisa: baseShare + (index < remainder ? 1 : 0),
  }));
}

// 2. Exact Split Validation
export function validateExactSplit(
  totalPaisa: number,
  splits: SplitParticipant[]
): { valid: boolean; error?: string } {
  if (splits.length === 0) {
    return { valid: false, error: 'At least one participant is required.' };
  }
  for (const s of splits) {
    if (s.owedPaisa < 0 || !Number.isInteger(s.owedPaisa)) {
      return { valid: false, error: 'Split amounts must be valid non-negative values.' };
    }
  }
  const sum = splits.reduce((acc, s) => acc + s.owedPaisa, 0);
  if (sum !== totalPaisa) {
    const diff = totalPaisa - sum;
    return {
      valid: false,
      error: `Splits must equal total amount (${formatPkr(Math.abs(diff))} ${
        diff > 0 ? 'remaining' : 'over'
      }).`,
    };
  }
  return { valid: true };
}

// 3. Calculate Net Balances for all group members
export function calculateNetBalances(
  memberIds: string[],
  expenses: ExpenseRecord[],
  settlements: SettlementRecord[]
): Record<string, number> {
  const balances: Record<string, number> = {};
  for (const id of memberIds) {
    balances[id] = 0;
  }

  for (const exp of expenses) {
    if (balances[exp.paidBy] !== undefined) {
      balances[exp.paidBy] += exp.amountPaisa;
    }
    for (const split of exp.splits) {
      if (balances[split.userId] !== undefined) {
        balances[split.userId] -= split.owedPaisa;
      }
    }
  }

  for (const set of settlements) {
    if (balances[set.paidBy] !== undefined) {
      balances[set.paidBy] += set.amountPaisa;
    }
    if (balances[set.paidTo] !== undefined) {
      balances[set.paidTo] -= set.amountPaisa;
    }
  }

  return balances;
}

// 4. Debt Simplification (Greedy Largest Debtor -> Largest Creditor)
export function simplifyDebts(
  netBalances: Record<string, number>
): SimplifiedPayment[] {
  const debtors: { userId: string; amount: number }[] = [];
  const creditors: { userId: string; amount: number }[] = [];

  for (const [userId, bal] of Object.entries(netBalances)) {
    if (bal < 0) debtors.push({ userId, amount: Math.abs(bal) });
    else if (bal > 0) creditors.push({ userId, amount: bal });
  }

  const payments: SimplifiedPayment[] = [];

  while (debtors.length > 0 && creditors.length > 0) {
    // Sort descending so largest debtor matches largest creditor
    debtors.sort((a, b) => b.amount - a.amount);
    creditors.sort((a, b) => b.amount - a.amount);

    const debtor = debtors[0];
    const creditor = creditors[0];
    const transfer = Math.min(debtor.amount, creditor.amount);

    if (transfer > 0) {
      payments.push({
        from: debtor.userId,
        to: creditor.userId,
        amountPaisa: transfer,
      });
    }

    debtor.amount -= transfer;
    creditor.amount -= transfer;

    if (debtor.amount === 0) debtors.shift();
    if (creditor.amount === 0) creditors.shift();
  }

  return payments;
}