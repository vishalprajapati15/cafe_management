import { NextResponse } from "next/server";
import mongoose from "mongoose";
import dbConnect from "@/lib/mongodb";
import Entry from "@/models/Entry";
import Expense from "@/models/Expense";
import { getTodayRangeIST, getThisMonthRangeIST } from "@/lib/date-utils";
import { requireSession, handleApiError } from "@/lib/permissions";

export async function GET() {
  try {
    const session = await requireSession(["partner"]);
    await dbConnect();

    const shopId = new mongoose.Types.ObjectId(session.shopId);
    const createdBy = new mongoose.Types.ObjectId(session.userId);
    const { start: todayStart, end: todayEnd } = getTodayRangeIST();
    const { start: monthStart, end: monthEnd } = getThisMonthRangeIST();

    const [todayAgg, monthAgg, todayExpAgg, monthExpAgg] = await Promise.all([
      Entry.aggregate([
        { $match: { shopId, createdBy, createdAt: { $gte: todayStart, $lt: todayEnd } } },
        {
          $group: {
            _id: null,
            totalEntries: { $sum: 1 },
            totalCollection: { $sum: "$amount" },
            partnerShare: { $sum: "$partnerShare" },
            ownerShare: { $sum: "$ownerShare" },
            cashCollection: { $sum: { $cond: [{ $eq: ["$paymentMethod", "cash"] }, "$amount", 0] } },
            upiCollection: { $sum: { $cond: [{ $eq: ["$paymentMethod", "upi"] }, "$amount", 0] } },
            ownerShareCash: { $sum: { $cond: [{ $eq: ["$paymentMethod", "cash"] }, "$ownerShare", 0] } },
            ownerShareUpi: { $sum: { $cond: [{ $eq: ["$paymentMethod", "upi"] }, "$ownerShare", 0] } },
          },
        },
      ]),
      Entry.aggregate([
        { $match: { shopId, createdBy, createdAt: { $gte: monthStart, $lt: monthEnd } } },
        {
          $group: {
            _id: null,
            totalEntries: { $sum: 1 },
            totalCollection: { $sum: "$amount" },
            partnerEarnings: { $sum: "$partnerShare" },
          },
        },
      ]),
      Expense.aggregate([
        { $match: { shopId, userId: createdBy, createdAt: { $gte: todayStart, $lt: todayEnd } } },
        {
          $group: {
            _id: null,
            totalExpenses: { $sum: "$amount" },
            cashExpenses: { $sum: { $cond: [{ $eq: ["$paymentMethod", "cash"] }, "$amount", 0] } },
            upiExpenses: { $sum: { $cond: [{ $eq: ["$paymentMethod", "upi"] }, "$amount", 0] } },
            totalCount: { $sum: 1 },
          },
        },
      ]),
      Expense.aggregate([
        { $match: { shopId, userId: createdBy, createdAt: { $gte: monthStart, $lt: monthEnd } } },
        {
          $group: {
            _id: null,
            totalExpenses: { $sum: "$amount" },
            cashExpenses: { $sum: { $cond: [{ $eq: ["$paymentMethod", "cash"] }, "$amount", 0] } },
            upiExpenses: { $sum: { $cond: [{ $eq: ["$paymentMethod", "upi"] }, "$amount", 0] } },
            totalCount: { $sum: 1 },
          },
        },
      ]),
    ]);

    const today = todayAgg[0] ?? {
      totalEntries: 0,
      totalCollection: 0,
      partnerShare: 0,
      ownerShare: 0,
      cashCollection: 0,
      upiCollection: 0,
      ownerShareCash: 0,
      ownerShareUpi: 0,
    };
    const month = monthAgg[0] ?? { totalEntries: 0, totalCollection: 0, partnerEarnings: 0 };
    const expensesToday = todayExpAgg[0] ?? { totalExpenses: 0, cashExpenses: 0, upiExpenses: 0, totalCount: 0 };
    const expensesMonth = monthExpAgg[0] ?? { totalExpenses: 0, cashExpenses: 0, upiExpenses: 0, totalCount: 0 };

    return NextResponse.json({
      today: {
        totalEntries: today.totalEntries,
        totalCollection: today.totalCollection,
        partnerShare: today.partnerShare,
        ownerShare: today.ownerShare,
        cashCollection: today.cashCollection,
        upiCollection: today.upiCollection,
      },
      month: {
        totalEntries: month.totalEntries,
        totalCollection: month.totalCollection,
        partnerEarnings: month.partnerEarnings,
      },
      expensesToday: {
        totalExpenses: expensesToday.totalExpenses,
        cashExpenses: expensesToday.cashExpenses,
        upiExpenses: expensesToday.upiExpenses,
        totalCount: expensesToday.totalCount,
      },
      expensesMonth: {
        totalExpenses: expensesMonth.totalExpenses,
        cashExpenses: expensesMonth.cashExpenses,
        upiExpenses: expensesMonth.upiExpenses,
        totalCount: expensesMonth.totalCount,
      },
      balances: {
        netCash: today.cashCollection - expensesToday.cashExpenses,
        netUpi: today.upiCollection - expensesToday.upiExpenses,
        netCollection: today.totalCollection - expensesToday.totalExpenses,
        adjustedOwnerShare: today.ownerShare - expensesToday.totalExpenses,
        adjustedOwnerShareCash: today.ownerShareCash - expensesToday.cashExpenses,
        adjustedOwnerShareUpi: today.ownerShareUpi - expensesToday.upiExpenses,
        isCalculated: true,
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
