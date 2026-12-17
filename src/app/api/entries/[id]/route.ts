import { NextRequest, NextResponse } from "next/server";
import dbConnect from "@/lib/mongodb";
import Entry from "@/models/Entry";
import User from "@/models/User";
import {
  requireSession,
  handleApiError,
  ApiError,
  assertSameShop,
  assertValidObjectId,
} from "@/lib/permissions";

export async function GET(
  _req: NextRequest,
  { params }: { params: Promise<{ id: string }> }
) {
  try {
    const session = await requireSession();
    const { id } = await params;

    assertValidObjectId(id, "entry ID");

    await dbConnect();

    const entry = await Entry.findById(id)
      .populate({
        path: "createdBy",
        model: User,
        select: "name role",
      })
      .lean();

    if (!entry) {
      throw new ApiError("Entry not found.", 404);
    }

    assertSameShop(session, entry.shopId.toString());

    const creator = entry.createdBy as unknown as {
      _id?: { toString(): string };
    } | null;

    if (
      session.role !== "owner" &&
      creator?._id?.toString() !== session.userId
    ) {
      throw new ApiError(
        "You do not have permission to view this entry.",
        403
      );
    }

    return NextResponse.json({ entry });
  } catch (err) {
    return handleApiError(err);
  }
}