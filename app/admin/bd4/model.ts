export interface BDPost {
  date: string;
  posts: { time: string; img: string }[];
}

export type BDPostView = {
  date: string;
  posts: (BDPost["posts"][number] & { url: string })[];
};
