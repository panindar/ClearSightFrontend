// Removing zipSync import to reduce worker overhead. 🚀

self.onmessage = async (e: MessageEvent) => {
  const { file, chunkSize = 250 * 1024 * 1024 } = e.data; // default 250MB
  
  if (!file) return;

  const totalSize = file.size;
  let offset = 0;
  let chunkIndex = 0;

  self.postMessage({ type: 'start', totalChunks: Math.ceil(totalSize / chunkSize) });

  while (offset < totalSize) {
    const end = Math.min(offset + chunkSize, totalSize);
    
    // Map: Extract the 250MB slice without loading entire file
    const chunkBlob = file.slice(offset, end);
    
    const arrayBuffer = await chunkBlob.arrayBuffer();
    const uint8Array = new Uint8Array(arrayBuffer);

    // Upload directly from the worker to prevent freezing the main thread router
    const formData = new FormData();
    formData.append('file', new Blob([uint8Array], { type: 'text/csv' }), `chunk_${chunkIndex}.csv`);
    formData.append('chunkIndex', chunkIndex.toString());
    formData.append('filename', file.name);
    formData.append('isFinal', (end >= totalSize).toString());

    try {
      // Backend map-reduce ingestion endpoint
      await fetch('http://localhost:3000/api/upload-chunk', {
        method: 'POST',
        body: formData,
      });
      
      self.postMessage({
        type: 'chunk_uploaded',
        chunkIndex,
        progress: Math.round((end / totalSize) * 100)
      });
    } catch (error: any) {
       self.postMessage({ type: 'error', error: error.message });
       return;
    }

    offset = end;
    chunkIndex++;
  }

  self.postMessage({ type: 'complete' });
};
