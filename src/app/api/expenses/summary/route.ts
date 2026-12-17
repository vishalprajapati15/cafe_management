import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import dbConnect from "@/lib/mongodb";
import Entry from "@/models/Entry";
import Expense from "@/models/Expense";
import {
  getTodayRangeIST,
  getThisMonthRangeIST,
  getLast7DaysRangeIST,
  getLastNDayLabelsIST,
  getLastNMonthsRangeIST,
  getLastNMonthLabelsIST,
  getCustomRangeIST,
  IST_TIMEZONE,
} from "@/lib/date-utils";
import { requireSession, handleApiError, ApiError } from "@/lib/permissions";

export async function GET(req: NextRequest) {
  try {
    const session = await requireSession();
    await dbConnect();

    const shopId = new mongoose.Types.ObjectId(session.shopId);
    const isOwner = session.role === "owner";
    const userObjectId = new mongoose.Types.ObjectId(session.userId);

    const entryScope: Record<string, unknown> = isOwner
      ? { shopId }
      : { shopId, createdBy: userObjectId };
    const expenseScope: Record<string, unknown> = isOwner
      ? { shopId }
      : { shopId, userId: userObjectId };

    const { start: todayStart, end: todayEnd } = getTodayRangeIST();
    const { start: monthStart, end: monthEnd } = getThisMonthRangeIST();
    const { start: last7Start, end: last7End } = getLast7DaysRangeIST();
    const { start: monthsStart, end: monthsEnd } = getLastNMonthsRangeIST(6);

    const sp = req.nextUrl.searchParams;
    const dateFrom = sp.get("dateFrom");
    const dateTo = sp.get("dateTo");
    let customRange: { start: Date; end: Date } | null = null;
    if (dateFrom && dateTo) {
      try {
        customRange = getCustomRangeIST(dateFrom, dateTo);
      } catch (e) {
        throw new ApiError(e instanceof Error ? e.message : "Invalid date range.", 422);
      }
    }

    const [
      todayRevenueAgg,
      todayExpenseAgg,
      monthRevenueAgg,
      monthExpenseAgg,
      last7RevenueAgg,
      last7ExpenseAgg,
      monthlyExpenseTrendAgg,
      paymentSplitAgg,
      categoryAgg,
      customRevenueAgg,
      customExpenseAgg,
    ] = await Promise.all([
      Entry.aggregate([
        { $match: { ...entryScope, createdAt: { $gte: todayStart, $lt: todayEnd } } },
        {
          $group: {
            _id: null,
            total: { $sum: "$amount" },
            cash: { $sum: { $cond: [{ $eq: ["$paymentMethod", "cash"] }, "$amount", 0] } },
            upi: { $sum: { $cond: [{ $eq: ["$paymentMethod", "upi"] }, "$amount", 0] } },
          },
        },
      ]),
      Expense.aggregate([
        { $match: { ...expenseScope, createdAt: { $gte: todayStart, $lt: todayEnd } } },
        {
          $group: {
            _id: null,
            total: { $sum: "$amount" },
            cash: { $sum: { $cond: [{ $eq: ["$paymentMethod", "cash"] }, "$amount", 0] } },
            upi: { $sum: { $cond: [{ $eq: ["$paymentMethod", "upi"] }, "$amount", 0] } },
            count: { $sum: 1 },
          },
        },
      ]),
      Entry.aggregate([
        { $match: { ...entryScope, createdAt: { $gte: monthStart, $lt: monthEnd } } },
        {
          $group: {
            _id: null,
            total: { $sum: "$amount" },
            cash: { $sum: { $cond: [{ $eq: ["$paymentMethod", "cash"] }, "$amount", 0] } },
            upi: { $sum: { $cond: [{ $eq: ["$paymentMethod", "upi"] }, "$amount", 0] } },
          },
        },
      ]),
      Expense.aggregate([
        { $match: { ...expenseScope, createdAt: { $gte: monthStart, $lt: monthEnd } } },
        {
          $group: {
            _id: null,
            total: { $sum: "$amount" },
            cash: { $sum: { $cond: [{ $eq: ["$paymentMethod", "cash"] }, "$amount", 0] } },
            upi: { $sum: { $cond: [{ $eq: ["$paymentMethod", "upi"] }, "$amount", 0] } },
            count: { $sum: 1 },
          },
        },
      ]),
      Entry.aggregate([
        { $match: { ...entryScope, createdAt: { $gte: last7Start, $lt: last7End } } },
        {
          $project: {
            amount: 1,
            dayKey: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: IST_TIMEZONE } },
          },
        },
        { $group: { _id: "$dayKey", total: { $sum: "$amount" } } },
      ]),
      Expense.aggregate([
        { $match: { ...expenseScope, createdAt: { $gte: last7Start, $lt: last7End } } },
        {
          $project: {
            amount: 1,
            dayKey: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: IST_TIMEZONE } },
          },
        },
        { $group: { _id: "$dayKey", total: { $sum: "$amount" } } },
      ]),
      Expense.aggregate([
        { $match: { ...expenseScope, createdAt: { $gte: monthsStart, $lt: monthsEnd } } },
        {
          $project: {
            amount: 1,
            paymentMethod: 1,
            monthKey: { $dateToString: { format: "%Y-%m", date: "$createdAt", timezone: IST_TIMEZONE } },
          },
        },
        {
          $group: {
            _id: "$monthKey",
            total: { $sum: "$amount" },
            cash: { $sum: { $cond: [{ $eq: ["$paymentMethod", "cash"] }, "$amount", 0] } },
            upi: { $sum: { $cond: [{ $eq: ["$paymentMethod", "upi"] }, "$amount", 0] } },
          },
        },
      ]),
      Expense.aggregate([
        {
          $match: {
            ...expenseScope,
            createdAt: customRange
              ? { $gte: customRange.start, $lt: customRange.end }
              : { $gte: monthStart, $lt: monthEnd },
          },
        },
        { $group: { _id: "$paymentMethod", total: { $sum: "$amount" }, count: { $sum: 1 } } },
      ]),
      Expense.aggregate([
        {
          $match: {
            ...expenseScope,
            createdAt: customRange
              ? { $gte: customRange.start, $lt: customRange.end }
              : { $gte: monthStart, $lt: monthEnd },
          },
        },
        { $group: { _id: "$category", total: { $sum: "$amount" }, count: { $sum: 1 } } },
        { $sort: { total: -1 } },
      ]),
      customRange
        ? Entry.aggregate([
            { $match: { ...entryScope, createdAt: { $gte: customRange.start, $lt: customRange.end } } },
            {
              $group: {
                _id: null,
                total: { $sum: "$amount" },
                cash: { $sum: { $cond: [{ $eq: ["$paymentMethod", "cash"] }, "$amount", 0] } },
                upi: { $sum: { $cond: [{ $eq: ["$paymentMethod", "upi"] }, "$amount", 0] } },
              },
            },
          ])
        : Promise.resolve([]),
      customRange
        ? Expense.aggregate([
            { $match: { ...expenseScope, createdAt: { $gte: customRange.start, $lt: customRange.end } } },
            {
              $group: {
                _id: null,
                total: { $sum: "$amount" },
                cash: { $sum: { $cond: [{ $eq: ["$paymentMethod", "cash"] }, "$amount", 0] } },
                upi: { $sum: { $cond: [{ $eq: ["$paymentMethod", "upi"] }, "$amount", 0] } },
                count: { $sum: 1 },
              },
            },
          ])
        : Promise.resolve([]),
    ]);

    const todayRev = todayRevenueAgg[0] ?? { total: 0, cash: 0, upi: 0 };
    const todayExp = todayExpenseAgg[0] ?? { total: 0, cash: 0, upi: 0, count: 0 };
    const monthRev = monthRevenueAgg[0] ?? { total: 0, cash: 0, upi: 0 };
    const monthExp = monthExpenseAgg[0] ?? { total: 0, cash: 0, upi: 0, count: 0 };

    const dayLabels = getLastNDayLabelsIST(7);
    const revDayMap = new Map(last7RevenueAgg.map((d: { _id: string; total: number }) => [d._id, d.total]));
    const expDayMap = new Map(last7ExpenseAgg.map((d: { _id: string; total: number }) => [d._id, d.total]));
    const dailyRevenueVsExpense = dayLabels.map((date) => {
      const revenue = revDayMap.get(date) ?? 0;
      const expenses = expDayMap.get(date) ?? 0;
      return {
        date,
        revenue,
        expenses,
        netCollection: revenue - expenses,
      };
    });

    const monthLabels = getLastNMonthLabelsIST(6);
    const expMonthMap = new Map(
      monthlyExpenseTrendAgg.map((m: { _id: string; total: number; cash: number; upi: number }) => [m._id, m])
    );
    const monthlyExpenseTrends = monthLabels.map(({ key, label }) => {
      const row = expMonthMap.get(key);
      return {
        month: key,
        label,
        expenses: row?.total ?? 0,
        cashExpenses: row?.cash ?? 0,
        upiExpenses: row?.upi ?? 0,
      };
    });

    const cashSplit = paymentSplitAgg.find((p: { _id: string }) => p._id === "cash");
    const upiSplit = paymentSplitAgg.find((p: { _id: string }) => p._id === "upi");

    const customRev = customRevenueAgg[0] ?? { total: 0, cash: 0, upi: 0 };
    const customExp = customExpenseAgg[0] ?? { total: 0, cash: 0, upi: 0, count: 0 };

    return NextResponse.json({
      today: {
        revenue: todayRev.total,
        cashRevenue: todayRev.cash,
        upiRevenue: todayRev.upi,
        expenses: todayExp.total,
        cashExpenses: todayExp.cash,
        upiExpenses: todayExp.upi,
        expenseCount: todayExp.count,
        netCash: todayRev.cash - todayExp.cash,
        netUpi: todayRev.upi - todayExp.upi,
        netCollection: todayRev.total - todayExp.total,
      },
      month: {
        revenue: monthRev.total,
        cashRevenue: monthRev.cash,
        upiRevenue: monthRev.upi,
        expenses: monthExp.total,
        cashExpenses: monthExp.cash,
        upiExpenses: monthExp.upi,
        expenseCount: monthExp.count,
        netCash: monthRev.cash - monthExp.cash,
        netUpi: monthRev.upi - monthExp.upi,
        netCollection: monthRev.total - monthExp.total,
      },
      custom: customRange
        ? {
            revenue: customRev.total,
            cashRevenue: customRev.cash,
            upiRevenue: customRev.upi,
            expenses: customExp.total,
            cashExpenses: customExp.cash,
            upiExpenses: customExp.upi,
            expenseCount: customExp.count,
            netCash: customRev.cash - customExp.cash,
            netUpi: customRev.upi - customExp.upi,
            netCollection: customRev.total - customExp.total,
          }
        : null,
      charts: {
        dailyRevenueVsExpense,
        monthlyExpenseTrends,
        paymentDistribution: [
          { name: "Cash", value: cashSplit?.total ?? 0, count: cashSplit?.count ?? 0 },
          { name: "UPI", value: upiSplit?.total ?? 0, count: upiSplit?.count ?? 0 },
        ],
        categoryBreakdown: categoryAgg.map((c: { _id: string; total: number; count: number }) => ({
          category: c._id,
          total: c.total,
          count: c.count,
        })),
      },
      isCalculatedBalance: true,
    });
  } catch (err) {
    return handleApiError(err);
  }
}
