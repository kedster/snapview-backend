import { describe, it, expect, beforeEach, vi } from 'vitest';
import { CommentsService, type Comment } from '../src/comments';

// Mock D1Database interface
interface MockD1Result<T = Record<string, unknown>> {
  results: T[];
  success: boolean;
  meta: {
    changes: number;
    last_row_id: number;
    duration: number;
    size_after: number;
    rows_read: number;
    rows_written: number;
  };
}

interface MockD1PreparedStatement {
  bind(...values: unknown[]): MockD1PreparedStatement;
  first<T = Record<string, unknown>>(): Promise<T | null>;
  all<T = Record<string, unknown>>(): Promise<MockD1Result<T>>;
  run<T = Record<string, unknown>>(): Promise<MockD1Result<T>>;
}

interface MockD1Database {
  prepare(query: string): MockD1PreparedStatement;
  exec(query: string): Promise<{ count: number; duration: number }>;
}

describe('CommentsService', () => {
  let commentsService: CommentsService;
  let mockDb: MockD1Database;
  
  // In-memory storage for testing
  let testComments: Comment[] = [];
  let nextId = 1;

  beforeEach(() => {
    testComments = [];
    nextId = 1;

    // Create mock database
    mockDb = {
      prepare: (query: string) => {
        return {
          bind: (...values: unknown[]) => {
            return {
              bind: (...moreValues: unknown[]) => {
                const allValues = [...values, ...moreValues];
                return {
                  first: async () => {
                    if (query.includes('SELECT * FROM comments WHERE id = ?')) {
                      const id = allValues[0] as number;
                      return testComments.find(c => c.id === id) || null;
                    }
                    if (query.includes('INSERT INTO comments')) {
                      const [author, content] = allValues as [string, string];
                      const newComment: Comment = { id: nextId++, author, content };
                      testComments.push(newComment);
                      return newComment;
                    }
                    if (query.includes('UPDATE comments')) {
                      const [author, content, id] = allValues as [string, string, number];
                      const index = testComments.findIndex(c => c.id === id);
                      if (index === -1) return null;
                      testComments[index] = { id, author, content };
                      return testComments[index];
                    }
                    return null;
                  },
                  all: async () => {
                    if (query.includes('LIMIT ?')) {
                      const limit = allValues[0] as number;
                      return { 
                        results: testComments.slice(0, limit),
                        success: true,
                        meta: { changes: 0, last_row_id: 0, duration: 0, size_after: 0, rows_read: 0, rows_written: 0 }
                      };
                    }
                    return { 
                      results: testComments,
                      success: true,
                      meta: { changes: 0, last_row_id: 0, duration: 0, size_after: 0, rows_read: 0, rows_written: 0 }
                    };
                  },
                  run: async () => {
                    if (query.includes('DELETE FROM comments')) {
                      const id = allValues[0] as number;
                      const index = testComments.findIndex(c => c.id === id);
                      const changes = index !== -1 ? 1 : 0;
                      if (index !== -1) {
                        testComments.splice(index, 1);
                      }
                      return {
                        results: [],
                        success: true,
                        meta: { changes, last_row_id: 0, duration: 0, size_after: 0, rows_read: 0, rows_written: 0 }
                      };
                    }
                    return {
                      results: [],
                      success: true,
                      meta: { changes: 0, last_row_id: 0, duration: 0, size_after: 0, rows_read: 0, rows_written: 0 }
                    };
                  }
                } as any;
              },
              first: async () => {
                if (query.includes('SELECT * FROM comments WHERE id = ?')) {
                  const id = values[0] as number;
                  return testComments.find(c => c.id === id) || null;
                }
                if (query.includes('INSERT INTO comments')) {
                  const [author, content] = values as [string, string];
                  const newComment: Comment = { id: nextId++, author, content };
                  testComments.push(newComment);
                  return newComment;
                }
                if (query.includes('UPDATE comments')) {
                  const [author, content, id] = values as [string, string, number];
                  const index = testComments.findIndex(c => c.id === id);
                  if (index === -1) return null;
                  testComments[index] = { id, author, content };
                  return testComments[index];
                }
                return null;
              },
              all: async () => {
                if (query.includes('LIMIT ?')) {
                  const limit = values[0] as number;
                  return { 
                    results: testComments.slice(0, limit),
                    success: true,
                    meta: { changes: 0, last_row_id: 0, duration: 0, size_after: 0, rows_read: 0, rows_written: 0 }
                  };
                }
                return { 
                  results: testComments,
                  success: true,
                  meta: { changes: 0, last_row_id: 0, duration: 0, size_after: 0, rows_read: 0, rows_written: 0 }
                };
              },
              run: async () => {
                if (query.includes('DELETE FROM comments')) {
                  const id = values[0] as number;
                  const index = testComments.findIndex(c => c.id === id);
                  const changes = index !== -1 ? 1 : 0;
                  if (index !== -1) {
                    testComments.splice(index, 1);
                  }
                  return {
                    results: [],
                    success: true,
                    meta: { changes, last_row_id: 0, duration: 0, size_after: 0, rows_read: 0, rows_written: 0 }
                  };
                }
                return {
                  results: [],
                  success: true,
                  meta: { changes: 0, last_row_id: 0, duration: 0, size_after: 0, rows_read: 0, rows_written: 0 }
                };
              }
            } as any;
          },
          first: async () => {
            if (query === 'SELECT * FROM comments') {
              return testComments[0] || null;
            }
            return null;
          },
          all: async () => {
            return { 
              results: testComments,
              success: true,
              meta: { changes: 0, last_row_id: 0, duration: 0, size_after: 0, rows_read: 0, rows_written: 0 }
            };
          },
          run: async () => {
            return {
              results: [],
              success: true,
              meta: { changes: 0, last_row_id: 0, duration: 0, size_after: 0, rows_read: 0, rows_written: 0 }
            };
          }
        } as any;
      },
      exec: async (query: string) => {
        return { count: 0, duration: 0 };
      }
    };

    commentsService = new CommentsService(mockDb as any);
  });

  describe('insertComment', () => {
    it('should insert a new comment successfully', async () => {
      const author = 'John Doe';
      const content = 'This is a test comment';

      const result = await commentsService.insertComment(author, content);

      expect(result).toMatchObject({
        id: expect.any(Number),
        author,
        content
      });
      expect(result.id).toBeGreaterThan(0);
    });

    it('should insert multiple comments with incremental IDs', async () => {
      const comment1 = await commentsService.insertComment('Alice', 'First comment');
      const comment2 = await commentsService.insertComment('Bob', 'Second comment');

      expect(comment1.id).toBeLessThan(comment2.id);
      expect(comment1.author).toBe('Alice');
      expect(comment2.author).toBe('Bob');
    });
  });

  describe('getAllComments', () => {
    it('should return an empty array when no comments exist', async () => {
      const comments = await commentsService.getAllComments();
      expect(comments).toEqual([]);
    });

    it('should return all comments when they exist', async () => {
      // Insert test data
      await commentsService.insertComment('Alice', 'Comment 1');
      await commentsService.insertComment('Bob', 'Comment 2');
      await commentsService.insertComment('Charlie', 'Comment 3');

      const comments = await commentsService.getAllComments();

      expect(comments).toHaveLength(3);
      expect(comments[0].author).toBe('Alice');
      expect(comments[1].author).toBe('Bob');
      expect(comments[2].author).toBe('Charlie');
    });
  });

  describe('getComments', () => {
    beforeEach(async () => {
      // Insert test data for limit testing
      for (let i = 1; i <= 5; i++) {
        await commentsService.insertComment(`User${i}`, `Comment ${i}`);
      }
    });

    it('should return default 3 comments when no limit specified', async () => {
      const comments = await commentsService.getComments();
      expect(comments).toHaveLength(3);
    });

    it('should return specified number of comments when limit provided', async () => {
      const comments = await commentsService.getComments(2);
      expect(comments).toHaveLength(2);
    });

    it('should return all comments when limit exceeds available comments', async () => {
      const comments = await commentsService.getComments(10);
      expect(comments).toHaveLength(5);
    });
  });

  describe('getCommentById', () => {
    it('should return null when comment does not exist', async () => {
      const comment = await commentsService.getCommentById(999);
      expect(comment).toBeNull();
    });

    it('should return the correct comment when it exists', async () => {
      const inserted = await commentsService.insertComment('Test User', 'Test Content');
      const retrieved = await commentsService.getCommentById(inserted.id);

      expect(retrieved).toMatchObject({
        id: inserted.id,
        author: 'Test User',
        content: 'Test Content'
      });
    });
  });

  describe('updateComment', () => {
    it('should return null when trying to update non-existent comment', async () => {
      const result = await commentsService.updateComment(999, 'New Author', 'New Content');
      expect(result).toBeNull();
    });

    it('should update and return the comment when it exists', async () => {
      const inserted = await commentsService.insertComment('Original Author', 'Original Content');
      const updated = await commentsService.updateComment(inserted.id, 'Updated Author', 'Updated Content');

      expect(updated).toMatchObject({
        id: inserted.id,
        author: 'Updated Author',
        content: 'Updated Content'
      });
    });

    it('should persist the update in the database', async () => {
      const inserted = await commentsService.insertComment('Original', 'Original');
      await commentsService.updateComment(inserted.id, 'Updated', 'Updated');
      
      const retrieved = await commentsService.getCommentById(inserted.id);
      expect(retrieved?.author).toBe('Updated');
      expect(retrieved?.content).toBe('Updated');
    });
  });

  describe('deleteComment', () => {
    it('should return false when trying to delete non-existent comment', async () => {
      const result = await commentsService.deleteComment(999);
      expect(result).toBe(false);
    });

    it('should return true when successfully deleting a comment', async () => {
      const inserted = await commentsService.insertComment('Test User', 'Test Content');
      const result = await commentsService.deleteComment(inserted.id);
      expect(result).toBe(true);
    });

    it('should actually remove the comment from the database', async () => {
      const inserted = await commentsService.insertComment('Test User', 'Test Content');
      await commentsService.deleteComment(inserted.id);
      
      const retrieved = await commentsService.getCommentById(inserted.id);
      expect(retrieved).toBeNull();
    });
  });

  describe('SQL injection protection', () => {
    it('should handle special characters in author name', async () => {
      const specialAuthor = "O'Malley; DROP TABLE comments; --";
      const result = await commentsService.insertComment(specialAuthor, 'Safe content');
      
      expect(result.author).toBe(specialAuthor);
      
      // Verify table still exists by querying it
      const comments = await commentsService.getAllComments();
      expect(comments).toHaveLength(1);
    });

    it('should handle special characters in content', async () => {
      const specialContent = "Content with 'quotes' and \"double quotes\" and ; semicolons";
      const result = await commentsService.insertComment('Safe Author', specialContent);
      
      expect(result.content).toBe(specialContent);
    });
  });

  describe('edge cases', () => {
    it('should handle empty strings in author and content', async () => {
      const result = await commentsService.insertComment('', '');
      expect(result.author).toBe('');
      expect(result.content).toBe('');
    });

    it('should handle very long author names and content', async () => {
      const longAuthor = 'A'.repeat(1000);
      const longContent = 'B'.repeat(10000);
      
      const result = await commentsService.insertComment(longAuthor, longContent);
      expect(result.author).toBe(longAuthor);
      expect(result.content).toBe(longContent);
    });
  });
});