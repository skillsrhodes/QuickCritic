export interface PostRecord {
  mediaId: string;
  postedAt: string;
}

export interface PostsFile {
  posts: Record<string, PostRecord>;
}

export function emptyPosts(): PostsFile {
  return { posts: {} };
}

export function parsePosts(raw: string): PostsFile {
  const parsed = JSON.parse(raw) as Partial<PostsFile>;
  return { posts: parsed.posts ?? {} };
}

export function recordPost(file: PostsFile, slug: string, mediaId: string, postedAt: string): PostsFile {
  return { posts: { ...file.posts, [slug]: { mediaId, postedAt } } };
}
