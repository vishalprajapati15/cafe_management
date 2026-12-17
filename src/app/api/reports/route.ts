import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import dbConnect from "@/lib/mongodb";
import Entry from "@/models/Entry";
import Expense from "@/models/Expense";
import {
  getTodayRangeIST,
  getYesterdayRangeIST,
  getLast7DaysRangeIST,
  getThisMonthRangeIST,
  getCustomRangeIST,
  getLastNDayLabelsIST,
  getLastNMonthsRangeIST,
  getLastNMonthLabelsIST,
  IST_TIMEZONE,
} from "@/lib/date-utils";
import { requireSession, handleApiError, ApiError } from "@/lib/permissions";

export async function GET(req: NextRequest) {
  try {
    const session = await requireSession(["owner"]);
    await dbConnect();

    const period = req.nextUrl.searchParams.get("period") ?? "today";
    const dateFrom = req.nextUrl.searchParams.get("dateFrom");
    const dateTo = req.nextUrl.searchParams.get("dateTo");

    let range: { start: Date; end: Date };
    switch (period) {
      case "yesterday":
        range = getYesterdayRangeIST();
        break;
      case "week":
        range = getLast7DaysRangeIST();
        break;
      case "month":
        range = getThisMonthRangeIST();
        break;
      case "custom":
        if (!dateFrom || !dateTo) throw new ApiError("dateFrom and dateTo are required for a custom report.", 422);
        try {
          range = getCustomRangeIST(dateFrom, dateTo);
        } catch (e) {
          throw new ApiError(e instanceof Error ? e.message : "Invalid date range.", 422);
        }
        break;
      case "today":
      default:
        range = getTodayRangeIST();
    }

    const shopId = new mongoose.Types.ObjectId(session.shopId);
    const match = { shopId, createdAt: { $gte: range.start, $lt: range.end } };
    const { start: last7Start, end: last7End } = getLast7DaysRangeIST();
    const { start: monthsStart, end: monthsEnd } = getLastNMonthsRangeIST(6);

    const [
      totalsAgg,
      serviceWise,
      partnerWise,
      last7Revenue,
      last7Expenses,
      monthlyExpenseTrendAgg,
      expensePaymentSplitAgg,
      expenseCategoryAgg,
    ] = await Promise.all([
      Entry.aggregate([
        { $match: match },
        {
          $group: {
            _id: null,
            totalEntries: { $sum: 1 },
            totalRevenue: { $sum: "$amount" },
            ownerCollection: { $sum: "$ownerShare" },
            partnerCollection: { $sum: "$partnerShare" },
            workerGeneratedCollection: {
              $sum: { $cond: [{ $eq: ["$createdByRole", "worker"] }, "$amount", 0] },
            },
          },
        },
      ]),
      Entry.aggregate([
        { $match: match },
        { $group: { _id: "$serviceName", total: { $sum: "$amount" }, entries: { $sum: 1 } } },
        { $sort: { total: -1 } },
      ]),
      Entry.aggregate([
        { $match: { ...match, createdByRole: "partner" } },
        { $group: { _id: "$createdBy", total: { $sum: "$partnerShare" }, entries: { $sum: 1 } } },
        { $sort: { total: -1 } },
        { $lookup: { from: "users", localField: "_id", foreignField: "_id", as: "user" } },
        { $unwind: "$user" },
        { $project: { name: "$user.name", total: 1, entries: 1 } },
      ]),
      Entry.aggregate([
        { $match: { shopId, createdAt: { $gte: last7Start, $lt: last7End } } },
        {
          $project: {
            amount: 1,
            dayKey: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: IST_TIMEZONE } },
          },
        },
        { $group: { _id: "$dayKey", total: { $sum: "$amount" } } },
      ]),
      Expense.aggregate([
        { $match: { shopId, createdAt: { $gte: last7Start, $lt: last7End } } },
        {
          $project: {
            amount: 1,
            dayKey: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: IST_TIMEZONE } },
          },
        },
        { $group: { _id: "$dayKey", total: { $sum: "$amount" } } },
      ]),
      Expense.aggregate([
        { $match: { shopId, createdAt: { $gte: monthsStart, $lt: monthsEnd } } },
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
        { $match: match },
        { $group: { _id: "$paymentMethod", total: { $sum: "$amount" }, count: { $sum: 1 } } },
      ]),
      Expense.aggregate([
        { $match: match },
        { $group: { _id: "$category", total: { $sum: "$amount" }, count: { $sum: 1 } } },
        { $sort: { total: -1 } },
      ]),
    ]);

    const totals = totalsAgg[0] ?? {
      totalEntries: 0,
      totalRevenue: 0,
      ownerCollection: 0,
      partnerCollection: 0,
      workerGeneratedCollection: 0,
    };

    const dayLabels = getLastNDayLabelsIST(7);
    const dailyRevMap = new Map(last7Revenue.map((d: { _id: string; total: number }) => [d._id, d.total]));
    const dailyExpMap = new Map(last7Expenses.map((d: { _id: string; total: number }) => [d._id, d.total]));
    const dailyCollection = dayLabels.map((date) => ({ date, total: dailyRevMap.get(date) ?? 0 }));
    const dailyRevenueVsExpense = dayLabels.map((date) => {
      const revenue = dailyRevMap.get(date) ?? 0;
      const expenses = dailyExpMap.get(date) ?? 0;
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

    const cashSplit = expensePaymentSplitAgg.find((p: { _id: string }) => p._id === "cash");
    const upiSplit = expensePaymentSplitAgg.find((p: { _id: string }) => p._id === "upi");

    return NextResponse.json({
      period,
      range,
      totals,
      serviceWise: serviceWise.map((s) => ({ service: s._id, total: s.total, entries: s.entries })),
      partnerWise: partnerWise.map((p) => ({ partner: p.name, total: p.total, entries: p.entries })),
      dailyCollection,
      charts: {
        dailyRevenueVsExpense,
        monthlyExpenseTrends,
        paymentDistribution: [
          { name: "Cash", value: cashSplit?.total ?? 0, count: cashSplit?.count ?? 0 },
          { name: "UPI", value: upiSplit?.total ?? 0, count: upiSplit?.count ?? 0 },
        ],
        categoryBreakdown: expenseCategoryAgg.map((c: { _id: string; total: number; count: number }) => ({
          category: c._id,
          total: c.total,
          count: c.count,
        })),
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
