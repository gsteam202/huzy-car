import { unstable_cache } from 'next/cache';
import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import {
  CATALOG_PAGE_SIZE,
  catalogPage,
  catalogPageHref,
  catalogTotalPages,
} from '@/lib/catalog-pagination';
import { CatalogPagination } from '@/components/common/catalog-pagination';
import { Fragment } from "react";
import Link from "@/components/ads/ad-route-link";
import { prisma } from "@/lib/db";
import { MessageSquare, Eye, ThumbsUp, MessageCircle, PenSquare } from "lucide-react";
import AdBanner from "@/components/ads/ad-banner";
import { ContextualCrossLinks } from "@/components/common/contextual-cross-links";
import { buildBreadcrumbListJsonLd, buildCollectionPageJsonLd } from "@/lib/seo-jsonld";

export const revalidate = 30;

interface Props {
  searchParams: Promise<{
    board?: string;
    q?: string;
    page?: string;
  }>;
}

const loadCatalog = unstable_cache(async (where: any, page: number) => {
  const total = await prisma.post.count({ where });
  if (page > catalogTotalPages(total)) return { total, posts: [] };

  const posts = await prisma.post.findMany({
    where,
    include: {
      board: true,
      author: {
        select: { nickname: true, role: true },
      },
    },
    orderBy: [{ isPinned: "desc" }, { createdAt: "desc" }, { id: "desc" }],
    take: CATALOG_PAGE_SIZE,
    skip: (page - 1) * CATALOG_PAGE_SIZE,
  });
  return { total, posts };
}, ['car-community-catalog-v1'], { revalidate: 30 });

export async function generateMetadata({ searchParams }: Props): Promise<Metadata> {
  const { board: boardSlug, q, page: rawPage } = await searchParams;
  const page = catalogPage(rawPage); if (page === null) notFound();
  const canonical = 'https://car.huzy.net' + catalogPageHref('/community', page, { board: boardSlug, q });
  const title = `자동차 커뮤니티${page > 1 ? ' · ' + page + '페이지' : ''} | CAR HUZY`;
  const description = "신차·중고차 구매 상담, 예산별 차량 추천, 유지비·정비·출고 후기를 나누는 CAR HUZY 자동차 커뮤니티입니다.";
  return {
    title,
    description,
    alternates: { canonical },
    openGraph: {
      title,
      description,
      url: canonical,
      siteName: "CAR HUZY",
      locale: "ko_KR",
      type: "website",
      images: [{ url: "https://car.huzy.net/icon-512.png", width: 512, height: 512, alt: "CAR HUZY 로고" }],
    },
    twitter: {
      card: "summary_large_image",
      title,
      description,
      images: ["https://car.huzy.net/icon-512.png"],
    },
    robots: { index: !(q || boardSlug), follow: true },
  };
}

export default async function CommunityPage({ searchParams }: Props) {
  const { board: boardSlug, q, page: rawPage } = await searchParams;
  const page = catalogPage(rawPage); if (page === null) notFound();

  const boards = await prisma.board.findMany({
    where: { isActive: true },
    orderBy: { orderIndex: "asc" },
  });

  const where: any = {};
  if (boardSlug) {
    where.board = { slug: boardSlug };
  }
  if (q) {
    where.OR = [
      { title: { contains: q } },
      { content: { contains: q } },
    ];
  }

  const { total, posts } = await loadCatalog(where, page);
  if (page > catalogTotalPages(total)) notFound();

  const pageUrl = "https://car.huzy.net" + catalogPageHref("/community", page, { board: boardSlug, q });
  const activeBoard = boardSlug ? boards.find((b) => b.slug === boardSlug) : undefined;
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      buildBreadcrumbListJsonLd(
        [
          { name: "홈", url: "https://car.huzy.net" },
          { name: "커뮤니티", url: "https://car.huzy.net/community" },
          ...(activeBoard
            ? [{ name: activeBoard.name, url: `https://car.huzy.net/community?board=${activeBoard.slug}` }]
            : []),
        ],
        `${pageUrl}#breadcrumb`,
      ),
      buildCollectionPageJsonLd({
        url: pageUrl,
        name: activeBoard ? `${activeBoard.name} | CAR HUZY 커뮤니티` : "자동차 구매 & 유지 상담 커뮤니티 | CAR HUZY",
        description:
          "신차·중고차 구매 상담, 예산별 차량 추천, 유지비·정비·출고 후기를 나누는 CAR HUZY 자동차 커뮤니티입니다.",
      }),
    ],
  };

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd) }}
      />
      {/* Top Banner */}
      <AdBanner slot="page-top-slot" compact />

      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-200 pb-6">
        <div>
          <div className="flex items-center gap-2 text-xs font-bold text-blue-600 uppercase tracking-wider">
            <MessageSquare className="w-4 h-4" />
            <span>CAR HUZY COMMUNITY</span>
          </div>
          <h1 className="text-3xl font-black text-slate-900 tracking-tight mt-1">
            자동차 구매 & 유지 상담 커뮤니티
          </h1>
          <p className="text-sm text-slate-500 mt-1">
            신차·중고차 견적 상담, 내 예산 질문, 차종별 오너들의 생생한 주행 후기를 나누는 공간입니다.
          </p>
        </div>

        <Link
          href="/community/write"
          className="px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white font-bold rounded-xl text-xs flex items-center gap-2 shadow-sm shadow-blue-500/20 transition-all self-start sm:self-auto"
        >
          <PenSquare className="w-4 h-4" />
          <span>글쓰기</span>
        </Link>
      </div>

      {/* Board Tabs */}
      <div className="flex items-center gap-2 overflow-x-auto pb-2 scrollbar-none">
        <Link
          href="/community"
          className={`px-4 py-2 rounded-xl text-xs font-bold shrink-0 transition-all ${
            !boardSlug
              ? "bg-slate-900 text-white shadow-sm"
              : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
          }`}
        >
          전체글
        </Link>
        {boards.map((b) => (
          <Link
            key={b.slug}
            href={`/community?board=${b.slug}`}
            className={`px-4 py-2 rounded-xl text-xs font-bold shrink-0 transition-all ${
              boardSlug === b.slug
                ? "bg-blue-600 text-white shadow-sm shadow-blue-500/20"
                : "bg-white text-slate-600 border border-slate-200 hover:bg-slate-50"
            }`}
          >
            {b.name}
          </Link>
        ))}
      </div>

      {/* Posts List */}
      <div className="bg-white rounded-3xl border border-slate-200 shadow-sm divide-y divide-slate-100 overflow-hidden">
        {posts.length === 0 ? (
          <div className="p-12 text-center text-sm text-slate-400">
            아직 등록된 게시글이 없습니다. 첫 번째 글을 작성해보세요!
          </div>
        ) : (
          posts.map((p, idx) => (
            <Fragment key={p.id}>
              {idx === 4 && posts.length >= 8 && (
                <div className="p-4 bg-slate-50/70 border-b border-slate-100">
                  <AdBanner slot="content-mid-slot" />
                </div>
              )}
              <Link
                href={`/community/${p.id}`}
                className="p-5 sm:p-6 block hover:bg-slate-50/80 transition-colors group"
              >
              <div className="space-y-2">
                <div className="flex items-center gap-2">
                  <span className="px-2.5 py-0.5 rounded-md text-[11px] font-bold bg-slate-100 text-slate-700">
                    {p.board.name}
                  </span>
                  <span className="text-xs text-slate-400">
                    {p.author.nickname}
                  </span>
                  <span className="text-xs text-slate-300">•</span>
                  <span className="text-xs text-slate-400">
                    {new Date(p.createdAt).toLocaleDateString("ko-KR")}
                  </span>
                </div>

                <h2 className="font-extrabold text-base sm:text-lg text-slate-900 group-hover:text-blue-600 transition-colors line-clamp-1">
                  {p.title}
                </h2>

                <p className="text-xs sm:text-sm text-slate-500 line-clamp-2 leading-relaxed">
                  {p.content}
                </p>

                <div className="flex items-center gap-4 text-xs text-slate-400 pt-2">
                  <span className="flex items-center gap-1">
                    <Eye className="w-3.5 h-3.5" />
                    {p.viewCount}
                  </span>
                  <span className="flex items-center gap-1">
                    <ThumbsUp className="w-3.5 h-3.5" />
                    {p.likeCount}
                  </span>
                  <span className="flex items-center gap-1 text-blue-600 font-bold">
                    <MessageCircle className="w-3.5 h-3.5" />
                    댓글 {p.commentCount}
                  </span>
                </div>
              </div>
            </Link>
          </Fragment>
        ))
        )}
      </div>

      <ContextualCrossLinks currentPath="/community" />

      {/* Bottom Ad Banner */}
      <AdBanner slot="content-bottom-slot" />
      <CatalogPagination path="/community" page={page} total={total} filters={{ board: boardSlug, q }} />
    </div>
  );
}
