// Database service functions for comments

export interface Comment {
  id: number;
  author: string;
  content: string;
}

export class CommentsService {
  constructor(private db: D1Database) {}

  /**
   * Get all comments from the database
   */
  async getAllComments(): Promise<Comment[]> {
    const stmt = this.db.prepare("SELECT * FROM comments");
    const { results } = await stmt.all();
    return results as unknown as Comment[];
  }

  /**
   * Get a limited number of comments
   */
  async getComments(limit: number = 3): Promise<Comment[]> {
    const stmt = this.db.prepare("SELECT * FROM comments LIMIT ?");
    const { results } = await stmt.bind(limit).all();
    return results as unknown as Comment[];
  }

  /**
   * Get a comment by ID
   */
  async getCommentById(id: number): Promise<Comment | null> {
    const stmt = this.db.prepare("SELECT * FROM comments WHERE id = ?");
    const result = await stmt.bind(id).first();
    return result as unknown as Comment | null;
  }

  /**
   * Insert a new comment
   */
  async insertComment(author: string, content: string): Promise<Comment> {
    const stmt = this.db.prepare(
      "INSERT INTO comments (author, content) VALUES (?, ?) RETURNING *"
    );
    const result = await stmt.bind(author, content).first();
    return result as unknown as Comment;
  }

  /**
   * Update an existing comment
   */
  async updateComment(id: number, author: string, content: string): Promise<Comment | null> {
    const stmt = this.db.prepare(
      "UPDATE comments SET author = ?, content = ? WHERE id = ? RETURNING *"
    );
    const result = await stmt.bind(author, content, id).first();
    return result as unknown as Comment | null;
  }

  /**
   * Delete a comment by ID
   */
  async deleteComment(id: number): Promise<boolean> {
    const stmt = this.db.prepare("DELETE FROM comments WHERE id = ?");
    const result = await stmt.bind(id).run();
    return result.meta.changes > 0;
  }
}