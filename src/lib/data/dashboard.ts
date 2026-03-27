export interface DashboardData {
  summary: {
    totalBooks: number;
    borrowedBooks: number;
    overdue: number; // TODO: will be calculated from database later
  };
  list: {
    title: string;
    author: string;
    totalCopies: number;
    available: number;
    borrowed: number;
  }[];
}

export async function getDashboardData(query: string = ""): Promise<DashboardData> {
  // Mock raw database books
  const mockBooks = [
    { id: "1", title: "The Great Gatsby", author: "F. Scott Fitzgerald", isOut: false },
    { id: "2", title: "The Great Gatsby", author: "F. Scott Fitzgerald", isOut: true },
    { id: "3", title: "1984", author: "George Orwell", isOut: false },
    { id: "4", title: "1984", author: "George Orwell", isOut: false },
    { id: "5", title: "To Kill a Mockingbird", author: "Harper Lee", isOut: true },
    { id: "6", title: "Clean Code", author: "Robert C. Martin", isOut: false },
  ];

  let totalBooks = 0;
  let borrowedBooks = 0;

  // Aggregate by title + author
  const aggregatedMap = new Map<string, any>();
  
  mockBooks.forEach(book => {
    totalBooks += 1;
    if (book.isOut) {
      borrowedBooks += 1;
    }

    const key = `${book.title}|${book.author}`;
    if (!aggregatedMap.has(key)) {
      aggregatedMap.set(key, {
        title: book.title,
        author: book.author,
        totalCopies: 0,
        available: 0,
        borrowed: 0
      });
    }
    const record = aggregatedMap.get(key);
    record.totalCopies += 1;
    if (book.isOut) {
      record.borrowed += 1;
    } else {
      record.available += 1;
    }
  });

  let inventory = Array.from(aggregatedMap.values());

  if (query) {
    inventory = inventory.filter(
      item => item.title.toLowerCase().includes(query) || item.author.toLowerCase().includes(query)
    );
  }

  return {
    summary: {
      totalBooks,
      borrowedBooks,
      overdue: 2, // TODO: will be calculated from database later
    },
    list: inventory,
  };
}
