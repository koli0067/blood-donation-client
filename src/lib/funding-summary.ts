export type Contribution = {
  _id?: string;
  donorName?: string;
  donorEmail?: string;
  amount: number | string;
  currency?: string;
  createdAt?: string;
  date?: string;
};

type FundingData = {
  contributions?: Contribution[];
  fundings?: Contribution[];
  totalAmount?: number;
  totalCount?: number;
  currency?: string;
  pagination?: { total?: number };
};

export type FundingResponse = {
  success?: boolean;
  data?: Contribution[] | FundingData;
  totalAmount?: number;
  totalCount?: number;
  currency?: string;
  message?: string;
};

export function getFundingSummary(response: FundingResponse) {
  const data = response.data;
  const contributions = Array.isArray(data)
    ? data
    : (data?.contributions ?? data?.fundings);

  if (!contributions) {
    throw new Error("The funding response did not include contributions.");
  }

  const sum = contributions.reduce(
    (total, contribution) => total + Number(contribution.amount || 0),
    0,
  );
  const total = !data || Array.isArray(data) ? undefined : data.totalAmount;
  const totalCount =
    !data || Array.isArray(data)
      ? undefined
      : (data.totalCount ?? data.pagination?.total);
  const amount = response.totalAmount ?? total;
  const currency =
    (!data || Array.isArray(data) ? undefined : data.currency) ||
    contributions.find((item) => item.currency)?.currency ||
    response.currency ||
    "USD";

  return {
    contributions,
    totalAmount: Number.isFinite(Number(amount)) ? Number(amount) : sum,
    totalCount: response.totalCount ?? totalCount ?? contributions.length,
    currency,
  };
}

export function formatFundingCurrency(amount: number, currency: string) {
  const normalizedCurrency = currency.toUpperCase();
  try {
    return new Intl.NumberFormat("en-US", {
      style: "currency",
      currency: normalizedCurrency,
    }).format(amount);
  } catch {
    return `${amount.toLocaleString("en-US")} ${normalizedCurrency}`;
  }
}
