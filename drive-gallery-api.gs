const DRIVE_FOLDER_ID = '1W0A_N9qaXPg1_KKTOBN-AD0wjk4w7LxU';

function doGet(event) {
  const callback = event && event.parameter && event.parameter.callback;
  const result = { files: listGalleryPhotos() };

  if (!callback || !/^[A-Za-z_$][A-Za-z0-9_$]*$/.test(callback)) {
    return ContentService
      .createTextOutput(JSON.stringify(result))
      .setMimeType(ContentService.MimeType.JSON);
  }

  return ContentService
    .createTextOutput(`${callback}(${JSON.stringify(result)});`)
    .setMimeType(ContentService.MimeType.JAVASCRIPT);
}

function listGalleryPhotos() {
  const files = DriveApp.getFolderById(DRIVE_FOLDER_ID).getFiles();
  const photos = [];

  while (files.hasNext()) {
    const file = files.next();
    const mimeType = file.getMimeType();

    if (file.isTrashed() || !mimeType.startsWith('image/')) continue;

    photos.push({
      id: file.getId(),
      name: file.getName(),
      mimeType,
    });
  }

  return photos.sort((first, second) => first.name.localeCompare(second.name));
}
