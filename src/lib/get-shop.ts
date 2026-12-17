import dbConnect from "@/lib/mongodb";
import Shop from "@/models/Shop";

export async function getShopName(shopId: string): Promise<string> {
  try {
    await dbConnect();

    const shop = await Shop.findById(shopId)
      .select("shopName")
      .lean();

    return shop?.shopName ?? "Cafe Dashboard";
  } catch (error) {
    console.error("Failed to fetch shop name:", error);
    return "Cafe Dashboard";
  }
}
