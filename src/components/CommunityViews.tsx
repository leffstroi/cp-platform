'use client';

import React, { useState } from 'react';
import { supabase } from '@/lib/supabase';
import { ThumbsUp, ThumbsDown, MessageSquare, Plus, Eye } from 'lucide-react';

export function BlogsView({ posts, session, profile, onRefresh }: any) {
  const [title, setTitle] = useState('');
  const [content, setContent] = useState('');
  const [showForm, setShowForm] = useState(false);
  const [openPostId, setOpenPostId] = useState<number | null>(null);
  const [comments, setComments] = useState<any[]>([]);
  const [commentText, setCommentText] = useState('');

  async function handleCreatePost(e: React.FormEvent) {
    e.preventDefault();
    if (!session?.user) return;
    await supabase.from('posts').insert({
      author_id: session.user.id,
      author_username: profile?.username || 'User',
      title,
      content,
    });
    setTitle('');
    setContent('');
    setShowForm(false);
    onRefresh && onRefresh();
  }

  async function handleVote(post: any, val: number) {
    if (!session?.user) return alert('Войдите, чтобы оценивать посты');
    const field = val === 1 ? 'likes_count' : 'dislikes_count';
    await supabase.from('posts').update({ [field]: (post[field] || 0) + 1 }).eq('id', post.id);
    onRefresh && onRefresh();
  }

  async function toggleComments(postId: number) {
    if (openPostId === postId) return setOpenPostId(null);
    setOpenPostId(postId);
    const { data } = await supabase.from('post_comments').select('*').eq('post_id', postId).order('created_at');
    setComments(data || []);
  }

  async function handleAddComment(e: React.FormEvent) {
    e.preventDefault();
    if (!commentText.trim() || !session?.user || !openPostId) return;
    await supabase.from('post_comments').insert({
      post_id: openPostId,
      author_id: session.user.id,
      author_username: profile?.username || 'User',
      author_role: profile?.role || 'user',
      content: commentText,
    });
    setCommentText('');
    toggleComments(openPostId);
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-bold text-white">Блоги сообщества TrackCP</h2>
        {session && (
          <button onClick={() => setShowForm(!showForm)} className="flex items-center gap-1.5 px-4 py-2 rounded-xl bg-cyan-600 hover:bg-cyan-500 text-xs font-bold text-white">
            <Plus className="w-4 h-4" /> Написать пост
          </button>
        )}
      </div>

      {showForm && (
        <form onSubmit={handleCreatePost} className="bg-slate-900/90 border border-slate-700 rounded-2xl p-5 space-y-3">
          <input required value={title} onChange={(e) => setTitle(e.target.value)} placeholder="Заголовок поста..." className="w-full bg-slate-950 border border-slate-700 rounded-lg px-3 py-2 text-sm text-white" />
          <textarea required rows={4} value={content} onChange={(e) => setContent(e.target.value)} placeholder="Поделитесь разбором задачи, идеей или вопросом..." className="w-full bg-slate-950 border border-slate-700 rounded-lg p-3 text-sm text-white" />
          <button type="submit" className="px-5 py-2 rounded-xl bg-emerald-600 text-xs font-bold text-white">Опубликовать</button>
        </form>
      )}

      {posts.filter((p: any) => !p.contest_id).map((post: any) => (
        <div key={post.id} className="bg-slate-900/90 border border-slate-800 rounded-2xl p-6 space-y-3">
          <div className="flex items-center justify-between text-xs text-slate-400">
            <span>Автор: <b className="text-cyan-300">{post.author_username}</b></span>
            <span>{new Date(post.created_at).toLocaleDateString()}</span>
          </div>
          <h3 className="text-lg font-bold text-white">{post.title}</h3>
          <p className="text-sm text-slate-300 whitespace-pre-line">{post.content}</p>

          <div className="flex items-center gap-4 pt-3 border-t border-slate-800 text-xs">
            <button onClick={() => handleVote(post, 1)} className="flex items-center gap-1 text-emerald-400 hover:underline">
              <ThumbsUp className="w-4 h-4" /> {post.likes_count || 0}
            </button>
            <button onClick={() => handleVote(post, -1)} className="flex items-center gap-1 text-red-400 hover:underline">
              <ThumbsDown className="w-4 h-4" /> {post.dislikes_count || 0}
            </button>
            <button onClick={() => toggleComments(post.id)} className="flex items-center gap-1 text-slate-300 hover:text-white">
              <MessageSquare className="w-4 h-4" /> Комментарии
            </button>
          </div>

          {openPostId === post.id && (
            <div className="pt-3 space-y-3 border-t border-slate-800/80">
              {comments.map((c: any) => (
                <div key={c.id} className="p-2.5 rounded-lg bg-slate-950 text-xs">
                  <b className="text-cyan-300">{c.author_username}: </b>
                  <span className="text-slate-300">{c.content}</span>
                </div>
              ))}
              {session && (
                <form onSubmit={handleAddComment} className="flex gap-2">
                  <input value={commentText} onChange={(e) => setCommentText(e.target.value)} placeholder="Написать комментарий..." className="flex-1 bg-slate-950 border border-slate-700 rounded-lg px-3 py-1.5 text-xs text-white" />
                  <button type="submit" className="px-3 py-1.5 rounded-lg bg-cyan-600 text-xs font-bold text-white">OK</button>
                </form>
              )}
            </div>
          )}
        </div>
      ))}
    </div>
  );
}

export function StatusView({ submissions, session, isModOrAdmin }: any) {
  const [viewSub, setViewSub] = useState<any | null>(null);

  return (
    <div className="bg-slate-900/90 border border-slate-800 rounded-2xl divide-y divide-slate-800/60">
      <div className="p-4 text-xs font-bold uppercase text-slate-400">Статус последних посылок</div>
      {submissions.length === 0 ? (
        <div className="p-8 text-center text-xs text-slate-500">Пока нет отправленных решений</div>
      ) : (
        submissions.map((s: any) => {
          // Свой код видит сам пользователь (и модератор после контеста), чужой код скрыт
          const allowed = s.user_id === session?.user?.id || isModOrAdmin;
          return (
            <div key={s.id} className="p-4 flex flex-wrap items-center justify-between gap-3 text-xs">
              <div className="flex items-center gap-3">
                <span className="text-slate-500 font-mono">#{s.id}</span>
                <span className="font-bold text-cyan-300">{s.username || 'Coder'}</span>
                <span className="text-white">{s.problem_title}</span>
                <span className="px-2 py-0.5 rounded bg-slate-950 border border-slate-800 text-slate-400">{s.language}</span>
              </div>
              <div className="flex items-center gap-4">
                <span className="text-slate-400">{s.execution_time_ms || 15} ms</span>
                <span className={'font-bold ' + (s.verdict === 'AC' ? 'text-emerald-400' : 'text-red-400')}>{s.verdict}</span>
                {allowed ? (
                  <button onClick={() => setViewSub(s)} className="flex items-center gap-1 px-2.5 py-1 rounded bg-slate-800 hover:bg-slate-700 text-cyan-300">
                    <Eye className="w-3.5 h-3.5" /> Моё решение
                  </button>
                ) : (
                  <span className="text-slate-600">Скрыто</span>
                )}
              </div>
            </div>
          );
        })
      )}

      {viewSub && (
        <div className="fixed inset-0 bg-black/80 z-50 flex items-center justify-center p-4">
          <div className="bg-slate-900 border border-slate-700 rounded-2xl max-w-2xl w-full p-6 space-y-3">
            <div className="flex justify-between items-center">
              <span className="font-bold text-white text-sm">{viewSub.problem_title} • {viewSub.language} • {viewSub.verdict}</span>
              <button onClick={() => setViewSub(null)} className="text-slate-400 hover:text-white">✕</button>
            </div>
            <pre className="bg-slate-950 p-4 rounded-xl text-xs font-mono text-slate-200 max-h-96 overflow-auto border border-slate-800">
              {viewSub.source_code}
            </pre>
          </div>
        </div>
      )}
    </div>
  );
}
