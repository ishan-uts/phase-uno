export interface UploadCompleteEvent {
  uploadId: string;
  userId: string;
  status: string;
  phash: string;
  thumbPath: string;
}

// Team adds side effects here: notify their DB, send notifications, etc
export async function onUploadComplete(event: UploadCompleteEvent): Promise<void> {
  console.log(event);
}
