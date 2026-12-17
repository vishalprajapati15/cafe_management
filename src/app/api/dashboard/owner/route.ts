import { NextResponse } from "next/server";
import mongoose from "mongoose";
import dbConnect from "@/lib/mongodb";
import Entry from "@/models/Entry";
import Expense from "@/models/Expense";
import User from "@/models/User";
import { getTodayRangeIST } from "@/lib/date-utils";
import { requireSession, handleApiError } from "@/lib/permissions";

interface UserAggRow {
  _id: mongoose.Types.ObjectId;
  cash: number;
  upi: number;
  total: number;
}

export async function GET() {
  try {
    const session = await requireSession(["owner"]);
    await dbConnect();

    const shopId = new mongoose.Types.ObjectId(session.shopId);
    const { start: todayStart, end: todayEnd } = getTodayRangeIST();

    const [
      todayAgg,
      todayExpenseAgg,
      allUsers,
      entryByUserToday,
      expenseByUserToday,
    ] = await Promise.all([
      Entry.aggregate([
        { $match: { shopId, createdAt: { $gte: todayStart, $lt: todayEnd } } },
        {
          $group: {
            _id: null,
            totalCollection: { $sum: "$amount" },
            cashCollection: { $sum: { $cond: [{ $eq: ["$paymentMethod", "cash"] }, "$amount", 0] } },
            upiCollection: { $sum: { $cond: [{ $eq: ["$paymentMethod", "upi"] }, "$amount", 0] } },
          },
        },
      ]),
      Expense.aggregate([
        { $match: { shopId, createdAt: { $gte: todayStart, $lt: todayEnd } } },
        {
          $group: {
            _id: null,
            totalExpenses: { $sum: "$amount" },
            cashExpenses: { $sum: { $cond: [{ $eq: ["$paymentMethod", "cash"] }, "$amount", 0] } },
            upiExpenses: { $sum: { $cond: [{ $eq: ["$paymentMethod", "upi"] }, "$amount", 0] } },
          },
        },
      ]),
      User.find({ shopId, role: { $in: ["partner", "worker"] } })
        .select("name username mobile role")
        .sort({ name: 1 })
        .lean(),
      Entry.aggregate<UserAggRow>([
        { $match: { shopId, createdAt: { $gte: todayStart, $lt: todayEnd } } },
        {
          $group: {
            _id: "$createdBy",
            cash: { $sum: { $cond: [{ $eq: ["$paymentMethod", "cash"] }, "$amount", 0] } },
            upi: { $sum: { $cond: [{ $eq: ["$paymentMethod", "upi"] }, "$amount", 0] } },
            total: { $sum: "$amount" },
          },
        },
      ]),
      Expense.aggregate<UserAggRow>([
        { $match: { shopId, createdAt: { $gte: todayStart, $lt: todayEnd } } },
        {
          $group: {
            _id: "$userId",
            cash: { $sum: { $cond: [{ $eq: ["$paymentMethod", "cash"] }, "$amount", 0] } },
            upi: { $sum: { $cond: [{ $eq: ["$paymentMethod", "upi"] }, "$amount", 0] } },
            total: { $sum: "$amount" },
          },
        },
      ]),
    ]);

    const todaySummary = todayAgg[0] ?? {
      totalCollection: 0,
      cashCollection: 0,
      upiCollection: 0,
    };

    const todayExpenseSummary = todayExpenseAgg[0] ?? {
      totalExpenses: 0,
      cashExpenses: 0,
      upiExpenses: 0,
    };

    const entryMap = new Map(
      entryByUserToday.map((r) => [r._id.toString(), r])
    );
    const expenseMap = new Map(
      expenseByUserToday.map((r) => [r._id.toString(), r])
    );

    const buildUserRows = (role: "partner" | "worker") =>
      allUsers
        .filter((u) => u.role === role)
        .map((u) => {
          const id = u._id.toString();
          const rev = entryMap.get(id);
          const exp = expenseMap.get(id);
          return {
            _id: id,
            name: u.name,
            username: u.username ?? u.mobile,
            collectionCash: rev?.cash ?? 0,
            collectionUpi: rev?.upi ?? 0,
            collectionTotal: rev?.total ?? 0,
            expenseCash: exp?.cash ?? 0,
            expenseUpi: exp?.upi ?? 0,
            expenseTotal: exp?.total ?? 0,
          };
        });

    return NextResponse.json({
      today: {
        totalCollection: todaySummary.totalCollection,
        cashCollection: todaySummary.cashCollection,
        upiCollection: todaySummary.upiCollection,
      },
      expensesToday: {
        totalExpenses: todayExpenseSummary.totalExpenses,
        cashExpenses: todayExpenseSummary.cashExpenses,
        upiExpenses: todayExpenseSummary.upiExpenses,
      },
      balances: {
        netCash: todaySummary.cashCollection - todayExpenseSummary.cashExpenses,
        netUpi: todaySummary.upiCollection - todayExpenseSummary.upiExpenses,
        netCollection: todaySummary.totalCollection - todayExpenseSummary.totalExpenses,
      },
      partnerBreakdown: buildUserRows("partner"),
      workerBreakdown: buildUserRows("worker"),
    });
  } catch (err) {
    return handleApiError(err);
  }
}
