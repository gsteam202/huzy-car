import { NextRequest, NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { parseUsedCarSearchParams } from "@/lib/catalog-pagination";

export async function GET(req: NextRequest) {
  try {
    const { searchParams } = new URL(req.url);
    const parsed = parseUsedCarSearchParams(searchParams);
    if (!parsed.ok) {
      return NextResponse.json(
        { success: false, error: parsed.error },
        { status: 400 }
      );
    }

    const {
      brand,
      model,
      minYear,
      maxYear,
      minPrice,
      maxPrice,
      maxMileage,
      fuel,
      certifiedOnly,
      page,
      limit,
    } = parsed.value;

    const where: any = { listingStatus: "ACTIVE" };
    if (brand) where.brand = { slug: brand };
    if (model) where.model = { slug: model };
    if (minYear !== undefined || maxYear !== undefined) {
      where.year = {};
      if (minYear !== undefined) where.year.gte = minYear;
      if (maxYear !== undefined) where.year.lte = maxYear;
    }
    if (minPrice !== undefined || maxPrice !== undefined) {
      where.price = {};
      if (minPrice !== undefined) where.price.gte = minPrice;
      if (maxPrice !== undefined) where.price.lte = maxPrice;
    }
    if (maxMileage !== undefined) where.mileageKm = { lte: maxMileage };
    if (fuel) where.fuelType = fuel;
    if (certifiedOnly) where.isCertified = true;

    const [items, total] = await Promise.all([
      prisma.usedCarListing.findMany({
        where,
        include: {
          brand: true,
          model: true,
        },
        orderBy: { listedAt: "desc" },
        take: limit,
        skip: (page - 1) * limit,
      }),
      prisma.usedCarListing.count({ where }),
    ]);

    return NextResponse.json({
      success: true,
      data: items,
      meta: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit),
      },
    });
  } catch (error: any) {
    return NextResponse.json(
      { success: false, error: "중고차 매물 검색 중 오류가 발생했습니다." },
      { status: 500 }
    );
  }
}
