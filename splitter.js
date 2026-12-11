// splitter.js - Pure integer (paisa) split & debt-simplification logic

function pkrToPaisa(pkr) {
  return Math.round(Number(pkr) * 100);
}

function formatPkr(paisa) {
  const sign = paisa < 0 ? '-' : '';
  const abs = Math.abs(paisa);
  return `${sign}PKR ${(abs / 100).toFixed(2)}`;
}

function calculateEqualSplit(totalPaisa, participantIds) {
  const sorted = [...participantIds].sort();
  const count = sorted.length;
  const baseShare = Math.floor(totalPaisa / count);
  const remainder = totalPaisa % count;

  return sorted.map((userId, index) => ({
    userId,
    owedPaisa: baseShare + (index < remainder ? 1 : 0),
  }));
}

function validateExactSplit(totalPaisa, splits) {
  const sum = splits.reduce((acc, s) => acc + s.owedPaisa, 0);
  if (sum !== totalPaisa) {
    const diff = ((totalPaisa - sum) / 100).toFixed(2);
    return {
      valid: false,
      error: sum < totalPaisa
        ? `Splits are short by PKR ${diff}`
        : `Splits exceed total by PKR ${Math.abs(diff)}`,
    };
  }
  return { valid: true };
}

function calculateNetBalances(memberIds, expenses, settlements) {
  const balances = {};
  memberIds.forEach((id) => (balances[id] = 0));

  expenses.forEach((exp) => {
    balances[exp.paid_by] = (balances[exp.paid_by] || 0) + exp.amount_paisa;
    exp.splits.forEach((s) => {
      balances[s.user_id] = (balances[s.user_id] || 0) - s.owed_paisa;
    });
  });

  settlements.forEach((st) => {
    balances[st.paid_by] = (balances[st.paid_by] || 0) + st.amount_paisa;
    balances[st.paid_to] = (balances[st.paid_to] || 0) - st.amount_paisa;
  });

  return balances;
}

function simplifyDebts(netBalances) {
  const debtors = [];
  const creditors = [];

  for (const [userId, balance] of Object.entries(netBalances)) {
    if (balance < 0) debtors.push({ userId, amount: -balance });
    else if (balance > 0) creditors.push({ userId, amount: balance });
  }

  debtors.sort((a, b) => b.amount - a.amount);
  creditors.sort((a, b) => b.amount - a.amount);

  const payments = [];
  let i = 0;
  let j = 0;

  while (i < debtors.length && j < creditors.length) {
    const pay = Math.min(debtors[i].amount, creditors[j].amount);
    if (pay > 0) {
      payments.push({
        from: debtors[i].userId,
        to: creditors[j].userId,
        amountPaisa: pay,
      });
    }
    debtors[i].amount -= pay;
    creditors[j].amount -= pay;
    if (debtors[i].amount === 0) i++;
    if (creditors[j].amount === 0) j++;
  }

  return payments;
}