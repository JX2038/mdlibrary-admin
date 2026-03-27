export interface RecordData {
  id: string;
  borrowTime: string;
  userName: string;
  bookTitle: string;
  status: string;
  returnTime: string;
}

export async function getRecords(): Promise<RecordData[]> {
  const mockRecords = [
    {
      id: "1",
      borrowTime: "2024-05-10 09:30:00",
      userName: "Alice Smith",
      bookTitle: "The Great Gatsby",
      status: "Borrowed",
      returnTime: "-"
    },
    {
      id: "2",
      borrowTime: "2024-05-08 14:15:00",
      userName: "Bob Jones",
      bookTitle: "1984",
      status: "Returned",
      returnTime: "2024-05-15 10:00:00"
    },
    {
      id: "3",
      borrowTime: "2024-05-12 11:00:00",
      userName: "Charlie Brown",
      bookTitle: "To Kill a Mockingbird",
      status: "Borrowed",
      returnTime: "-"
    }
  ];

  return mockRecords;
}
