'use client';

import { useEffect, useState } from 'react';
import { ExternalLink, BookOpen, Newspaper } from 'lucide-react';

interface Item {
  title: string;
  link: string;
  description: string;
  sourceName: string;
  date: string;
}

export default function CarNaverReviews({ modelName }: { modelName: string }) {
  const [blogs, setBlogs] = useState<Item[]>([]);
  const [news, setNews] = useState<Item[]>([]);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    let active = true;
    fetch(`/api/cars/reviews?q=${encodeURIComponent(modelName)}`)
      .then((r) => r.json())
      .then((d) => {
        if (!active) return;
        if (Array.isArray(d.blogs)) setBlogs(d.blogs);
        if (Array.isArray(d.news)) setNews(d.news);
      })
      .catch(() => {})
      .finally(() => {
        if (active) setLoaded(true);
      });
    return () => {
      active = false;
    };
  }, [modelName]);

  if (!loaded || (blogs.length === 0 && news.length === 0)) return null;

  return (
    <div className="bg-white p-6 sm:p-8 rounded-3xl border border-slate-200 shadow-sm space-y-6">
      <div className="flex items-center gap-2">
        <span className="inline-flex items-center justify-center w-6 h-6 rounded-md bg-[#03c75a] text-white text-xs font-black">N</span>
        <h2 className="text-xl font-black text-slate-900 tracking-tight">
          {modelName} 네이버 시승기 &amp; 최신 뉴스
        </h2>
      </div>

      {blogs.length > 0 && (
        <div className="space-y-3">
          <h3 className="text-xs font-bold text-slate-500 flex items-center gap-1.5 uppercase tracking-wider">
            <BookOpen className="w-3.5 h-3.5 text-[#03c75a]" />
            <span>블로그 시승기 · 오너 후기</span>
          </h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            {blogs.map((item, idx) => (
              <a
                key={idx}
                href={item.link}
                target="_blank"
                rel="noopener noreferrer"
                className="block p-4 rounded-2xl bg-slate-50 hover:bg-emerald-50/60 border border-slate-200/80 transition-colors space-y-1.5"
              >
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500">
                  <span className="font-semibold text-emerald-700 truncate">{item.sourceName}</span>
                  <ExternalLink className="w-3.5 h-3.5 shrink-0 text-slate-400" />
                </div>
                <div className="text-sm font-bold text-slate-900 line-clamp-1">{item.title}</div>
                <p className="text-xs text-slate-600 line-clamp-2">{item.description}</p>
              </a>
            ))}
          </div>
        </div>
      )}

      {news.length > 0 && (
        <div className="space-y-2.5 pt-2 border-t border-slate-100">
          <h3 className="text-xs font-bold text-slate-500 flex items-center gap-1.5 uppercase tracking-wider">
            <Newspaper className="w-3.5 h-3.5 text-blue-600" />
            <span>관련 뉴스</span>
          </h3>
          <div className="space-y-2">
            {news.map((item, idx) => (
              <a
                key={idx}
                href={item.link}
                target="_blank"
                rel="noopener noreferrer"
                className="flex items-center justify-between gap-3 p-3 rounded-xl bg-slate-50 hover:bg-blue-50/50 border border-slate-100 transition-colors"
              >
                <span className="text-xs sm:text-sm font-semibold text-slate-800 line-clamp-1">{item.title}</span>
                <ExternalLink className="w-3.5 h-3.5 shrink-0 text-slate-400" />
              </a>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
