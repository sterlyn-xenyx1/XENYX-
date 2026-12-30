import { useState } from 'react';
import {
  Flag,
  Heart,
  MessageSquare,
  Send,
  ShieldCheck,
} from 'lucide-react';
import { useStore } from '../hooks/useStore';
import type { CommunityPost } from '../types';

const TOPICS: Array<'all' | CommunityPost['topic']> = [
  'all',
  'Nouveautés',
  'Style',
  'Idées',
  'Expériences',
];

export function CommunityPage() {
  const { posts, addPost, togglePostLike, addComment, reportPost } = useStore();
  const [topicFilter, setTopicFilter] = useState<'all' | CommunityPost['topic']>('all');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [topic, setTopic] = useState<CommunityPost['topic']>('Style');
  const [commentDrafts, setCommentDrafts] = useState<Record<string, string>>({});
  const [formError, setFormError] = useState<string | null>(null);

  const visiblePosts =
    topicFilter === 'all' ? posts : posts.filter((p) => p.topic === topicFilter);

  const handlePublish = (e: React.FormEvent) => {
    e.preventDefault();
    if (title.trim().length < 4 || body.trim().length < 8) {
      setFormError('Veuillez écrire un titre (4 caractères min.) et un message (8 min.).');
      return;
    }
    setFormError(null);
    addPost({ title, body, topic });
    setTitle('');
    setBody('');
  };

  const handleComment = (postId: string, e: React.FormEvent) => {
    e.preventDefault();
    const val = commentDrafts[postId]?.trim() ?? '';
    if (!val) return;
    addComment(postId, val);
    setCommentDrafts((prev) => ({ ...prev, [postId]: '' }));
  };

  return (
    <div className="xenyx-page-enter max-w-[1440px] mx-auto px-4 sm:px-6 py-12 sm:py-16 space-y-10">
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 pb-8 border-b border-white/10">
        <div>
          <p className="text-xs font-display tracking-[0.22em] text-[#A100FF] uppercase">
            Communauté Officielle
          </p>
          <h1 className="mt-2 font-display text-3xl sm:text-4xl font-bold text-white">
            Échangez autour de l’univers XENYX
          </h1>
          <p className="mt-2 text-sm text-slate-400 max-w-2xl">
            Partagez vos idées, commentez les collections, réagissez aux publications et signalez
            tout contenu inapproprié grâce au système de modération.
          </p>
        </div>

        <p className="inline-flex items-center gap-2 text-xs text-slate-300">
          <ShieldCheck className="w-4 h-4 text-[#007BFF]" />
          <span>Modération & protection des membres actives</span>
        </p>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Publish form */}
        <aside className="lg:col-span-4 space-y-6">
          <form onSubmit={handlePublish} className="xenyx-panel p-6 space-y-4">
            <h2 className="font-display text-lg font-semibold text-white">
              Publier un message
            </h2>

            {formError && (
              <p className="p-2.5 bg-red-950/60 border border-red-500/50 text-xs text-red-200">
                {formError}
              </p>
            )}

            <div>
              <label htmlFor="post-topic" className="block text-xs text-slate-300 mb-1">
                Sujet
              </label>
              <select
                id="post-topic"
                value={topic}
                onChange={(e) => setTopic(e.target.value as CommunityPost['topic'])}
                className="w-full px-3 py-2 text-sm bg-[#050510] border border-white/15 text-white focus:border-[#FFD700] focus:outline-none"
              >
                <option value="Style">Style</option>
                <option value="Idées">Idées</option>
                <option value="Expériences">Expériences</option>
                <option value="Nouveautés">Nouveautés</option>
              </select>
            </div>

            <div>
              <label htmlFor="post-title" className="block text-xs text-slate-300 mb-1">
                Titre
              </label>
              <input
                id="post-title"
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="Ex. Association veste et accessoires or"
                className="w-full px-3 py-2.5 text-sm bg-[#050510] border border-white/15 text-white focus:border-[#FFD700] focus:outline-none"
              />
            </div>

            <div>
              <label htmlFor="post-body" className="block text-xs text-slate-300 mb-1">
                Message
              </label>
              <textarea
                id="post-body"
                rows={4}
                value={body}
                onChange={(e) => setBody(e.target.value)}
                placeholder="Partagez votre idée ou votre expérience..."
                className="w-full px-3 py-2.5 text-sm bg-[#050510] border border-white/15 text-white focus:border-[#FFD700] focus:outline-none"
              />
            </div>

            <button
              type="submit"
              className="w-full inline-flex items-center justify-center gap-2 py-3 text-sm font-semibold text-white bg-[#A100FF] hover:bg-[#8900d9] transition-colors cursor-pointer"
            >
              <Send className="w-4 h-4 text-[#FFD700]" />
              Publier
            </button>
          </form>

          <div className="xenyx-panel-blue p-5 space-y-2 text-xs text-slate-400 leading-relaxed">
            <h3 className="font-display text-sm font-semibold text-white">
              Charte de sécurité communautaire
            </h3>
            <p>
              Respect mutuel, zéro contenu haineux, zéro spam. Chaque publication dispose d’un
              bouton de signalement pour examen prioritaire. Les données sont stockées localement
              dans ce navigateur tant qu’aucune base cloud n’est activée.
            </p>
          </div>
        </aside>

        {/* Feed */}
        <div className="lg:col-span-8 space-y-5">
          <div className="flex flex-wrap gap-2" role="tablist" aria-label="Filtrer les sujets">
            {TOPICS.map((t) => (
              <button
                key={t}
                type="button"
                role="tab"
                aria-selected={topicFilter === t}
                onClick={() => setTopicFilter(t)}
                className={`px-3.5 py-2 text-xs font-medium border transition-colors cursor-pointer ${
                  topicFilter === t
                    ? 'bg-[#A100FF]/30 border-[#FFD700] text-white'
                    : 'bg-[#080818] border-white/15 text-slate-300 hover:border-[#007BFF]'
                }`}
              >
                {t === 'all' ? 'Tous les sujets' : t}
              </button>
            ))}
          </div>

          {visiblePosts.length === 0 ? (
            <div className="xenyx-panel p-12 text-center text-sm text-slate-400">
              Aucune publication dans cette catégorie pour le moment.
            </div>
          ) : (
            <div className="space-y-5">
              {visiblePosts.map((post) => (
                <article key={post.id} className="xenyx-panel p-6 space-y-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-400">
                    <div className="flex items-center gap-2">
                      <span className="font-semibold text-white">{post.author}</span>
                      <span aria-hidden="true">·</span>
                      <span className="text-[#FFD700] font-display">{post.tier}</span>
                      <span aria-hidden="true">·</span>
                      <span>{post.topic}</span>
                    </div>
                    <span className="font-mono tabular-nums">
                      {new Date(post.createdAt).toLocaleDateString('fr-FR')}
                    </span>
                  </div>

                  <div>
                    <h3 className="font-display text-lg font-semibold text-white">
                      {post.title}
                    </h3>
                    <p className="mt-1.5 text-sm text-slate-300 leading-relaxed">{post.body}</p>
                  </div>

                  <div className="flex flex-wrap items-center gap-5 pt-3 border-t border-white/10 text-xs">
                    <button
                      type="button"
                      onClick={() => togglePostLike(post.id)}
                      className={`inline-flex items-center gap-1.5 transition-colors cursor-pointer ${
                        post.likedByMe
                          ? 'text-[#FFD700]'
                          : 'text-slate-300 hover:text-[#FFD700]'
                      }`}
                    >
                      <Heart
                        className="w-4 h-4"
                        fill={post.likedByMe ? 'currentColor' : 'none'}
                      />
                      <span className="font-mono tabular-nums">{post.likes}</span>
                    </button>

                    <span className="inline-flex items-center gap-1.5 text-slate-400">
                      <MessageSquare className="w-4 h-4 text-[#007BFF]" />
                      <span className="font-mono tabular-nums">{post.comments.length}</span>
                    </span>

                    <button
                      type="button"
                      onClick={() => reportPost(post.id)}
                      disabled={post.reportedByMe}
                      className={`ml-auto inline-flex items-center gap-1.5 transition-colors cursor-pointer disabled:cursor-default ${
                        post.reportedByMe
                          ? 'text-amber-400'
                          : 'text-slate-400 hover:text-amber-300'
                      }`}
                    >
                      <Flag className="w-3.5 h-3.5" />
                      <span>
                        {post.reportedByMe ? 'Signalé pour modération' : 'Signaler'}
                      </span>
                    </button>
                  </div>

                  {/* Comments */}
                  {post.comments.length > 0 && (
                    <div className="space-y-2.5 pt-3 border-t border-white/5">
                      {post.comments.map((c) => (
                        <div key={c.id} className="bg-[#050510] px-4 py-2.5 text-xs">
                          <span className="font-semibold text-slate-200">{c.author}</span>
                          <span className="text-slate-500 mx-2">·</span>
                          <span className="text-slate-300">{c.content}</span>
                        </div>
                      ))}
                    </div>
                  )}

                  <form onSubmit={(e) => handleComment(post.id, e)} className="flex gap-2 pt-1">
                    <input
                      type="text"
                      value={commentDrafts[post.id] ?? ''}
                      onChange={(e) =>
                        setCommentDrafts((prev) => ({
                          ...prev,
                          [post.id]: e.target.value,
                        }))
                      }
                      placeholder="Ajouter un commentaire..."
                      aria-label={`Commenter « ${post.title} »`}
                      className="flex-1 px-3 py-2 text-xs bg-[#050510] border border-white/15 focus:border-[#007BFF] focus:outline-none text-white"
                    />
                    <button
                      type="submit"
                      className="px-4 py-2 text-xs font-medium text-white bg-[#007BFF]/30 hover:bg-[#A100FF]/45 border border-[#007BFF]/70 cursor-pointer"
                    >
                      Envoyer
                    </button>
                  </form>
                </article>
              ))}
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
