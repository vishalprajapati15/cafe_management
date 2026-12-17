import { NextResponse } from "next/server";
import mongoose from "mongoose";
import dbConnect from "@/lib/mongodb";
import Entry from "@/models/Entry";
import Expense from "@/models/Expense";
import { getTodayRangeIST } from "@/lib/date-utils";
import { requireSession, handleApiError } from "@/lib/permissions";

export async function GET() {
  try {
    const session = await requireSession(["worker"]);
    await dbConnect();

    const shopId = new mongoose.Types.ObjectId(session.shopId);
    const createdBy = new mongoose.Types.ObjectId(session.userId);
    const { start, end } = getTodayRangeIST();

    const [entryAgg, expenseAgg] = await Promise.all([
      Entry.aggregate([
        { $match: { shopId, createdBy, createdAt: { $gte: start, $lt: end } } },
        {
          $group: {
            _id: null,
            totalEntries: { $sum: 1 },
            totalCollection: { $sum: "$amount" },
            cashCollection: { $sum: { $cond: [{ $eq: ["$paymentMethod", "cash"] }, "$amount", 0] } },
            upiCollection: { $sum: { $cond: [{ $eq: ["$paymentMethod", "upi"] }, "$amount", 0] } },
          },
        },
      ]),
      Expense.aggregate([
        { $match: { shopId, userId: createdBy, createdAt: { $gte: start, $lt: end } } },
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

    const today = entryAgg[0] ?? {
      totalEntries: 0,
      totalCollection: 0,
      cashCollection: 0,
      upiCollection: 0,
    };

    const expensesToday = expenseAgg[0] ?? {
      totalExpenses: 0,
      cashExpenses: 0,
      upiExpenses: 0,
      totalCount: 0,
    };

    return NextResponse.json({
      today: {
        totalEntries: today.totalEntries,
        totalCollection: today.totalCollection,
        cashCollection: today.cashCollection,
        upiCollection: today.upiCollection,
      },
      expensesToday: {
        totalExpenses: expensesToday.totalExpenses,
        cashExpenses: expensesToday.cashExpenses,
        upiExpenses: expensesToday.upiExpenses,
        totalCount: expensesToday.totalCount,
      },
      balances: {
        netCash: today.cashCollection - expensesToday.cashExpenses,
        netUpi: today.upiCollection - expensesToday.upiExpenses,
        netCollection: today.totalCollection - expensesToday.totalExpenses,
        isCalculated: true,
      },
    });
  } catch (err) {
    return handleApiError(err);
  }
}
