import { NextRequest, NextResponse } from "next/server";
import mongoose from "mongoose";
import dbConnect from "@/lib/mongodb";
import Entry from "@/models/Entry";
import { getThisMonthRangeIST, getCustomRangeIST, IST_TIMEZONE } from "@/lib/date-utils";
import { requireSession, handleApiError, ApiError } from "@/lib/permissions";

export async function GET(req: NextRequest) {
  try {
    const session = await requireSession(["partner"]);
    await dbConnect();

    const shopId = new mongoose.Types.ObjectId(session.shopId);
    const createdBy = new mongoose.Types.ObjectId(session.userId);

    const dateFrom = req.nextUrl.searchParams.get("dateFrom");
    const dateTo = req.nextUrl.searchParams.get("dateTo");
    let range: { start: Date; end: Date };
    if (dateFrom && dateTo) {
      try {
        range = getCustomRangeIST(dateFrom, dateTo);
      } catch (e) {
        throw new ApiError(e instanceof Error ? e.message : "Invalid date range.", 422);
      }
    } else {
      range = getThisMonthRangeIST();
    }
    const { start, end } = range;

    const [summaryAgg, dailyAgg, serviceAgg, monthlyHistory] = await Promise.all([
      Entry.aggregate([
        { $match: { shopId, createdBy, createdAt: { $gte: start, $lt: end } } },
        {
          $group: {
            _id: null,
            totalEntries: { $sum: 1 },
            totalCollection: { $sum: "$amount" },
            partnerShare: { $sum: "$partnerShare" },
            ownerShare: { $sum: "$ownerShare" },
          },
        },
      ]),
      Entry.aggregate([
        { $match: { shopId, createdBy, createdAt: { $gte: start, $lt: end } } },
        {
          $project: {
            amount: 1,
            dayKey: { $dateToString: { format: "%Y-%m-%d", date: "$createdAt", timezone: IST_TIMEZONE } },
          },
        },
        { $group: { _id: "$dayKey", total: { $sum: "$amount" } } },
        { $sort: { _id: 1 } },
      ]),
      Entry.aggregate([
        { $match: { shopId, createdBy, createdAt: { $gte: start, $lt: end } } },
        { $group: { _id: "$serviceName", total: { $sum: "$amount" }, partnerShare: { $sum: "$partnerShare" } } },
        { $sort: { total: -1 } },
      ]),
      Entry.aggregate([
        { $match: { shopId, createdBy } },
        {
          $project: {
            partnerShare: 1,
            monthKey: { $dateToString: { format: "%Y-%m", date: "$createdAt", timezone: IST_TIMEZONE } },
          },
        },
        { $group: { _id: "$monthKey", partnerEarnings: { $sum: "$partnerShare" } } },
        { $sort: { _id: -1 } },
        { $limit: 6 },
      ]),
    ]);

    const summary = summaryAgg[0] ?? { totalEntries: 0, totalCollection: 0, partnerShare: 0, ownerShare: 0 };

    return NextResponse.json({
      summary,
      dailyCollection: dailyAgg.map((d) => ({ date: d._id, total: d.total })),
      serviceWise: serviceAgg.map((s) => ({ service: s._id, total: s.total, partnerShare: s.partnerShare })),
      monthlyEarnings: monthlyHistory.map((m) => ({ month: m._id, partnerEarnings: m.partnerEarnings })).reverse(),
    });
  } catch (err) {
    return handleApiError(err);
  }
}
