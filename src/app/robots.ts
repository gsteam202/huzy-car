import { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  const disallow = ["/api/", "/admin/", "/mypage/", "/auth/", "/community/write"];
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow,
      },
      {
        userAgent: [
          "Googlebot",
          "Yeti",
          "Google-InspectionTool",
          "Mediapartners-Google",
          "AdsBot-Google",
        ],
        allow: "/",
        disallow,
      },
    ],
    sitemap: "https://car.huzy.net/sitemap.xml",
  };
}
