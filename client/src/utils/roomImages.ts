const ROOM_IMAGES = [
  '/rooms/room-1.png',
  '/rooms/room-2.png',
  '/rooms/room-3.png',
  '/rooms/room-4.png',
];

export const getRoomImage = (images: string[] | undefined, code: string) => {
  const uploadedImage = images?.find(Boolean);
  if (uploadedImage) return uploadedImage;

  const imageIndex = [...code].reduce((sum, character) => sum + character.charCodeAt(0), 0) % ROOM_IMAGES.length;
  return ROOM_IMAGES[imageIndex];
};
