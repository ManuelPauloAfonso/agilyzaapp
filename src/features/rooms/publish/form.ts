import type { Room } from '../schemas';
import { cityCenter } from './cities';
import type { PublishFormValues, PublishPhoto } from './schemas';

export function emptyPublishValues(): PublishFormValues {
  return {
    title: '',
    description: '',
    city: '',
    area: '',
    approxLocation: cityCenter('Lisboa'),
    pricePerMonth: 300,
    billsIncluded: false,
    roomType: 'single',
    furnished: true,
    privateBathroom: false,
    floor: 0,
    houseRooms: null,
    availableFrom: new Date(),
    rules: [],
    photos: [],
  };
}

/** Preenche o formulário a partir de um quarto existente (edição). */
export function roomToPublishValues(room: Room): PublishFormValues {
  return {
    title: room.title,
    description: room.description ?? '',
    city: room.city,
    area: room.area,
    approxLocation: room.approxLocation ?? cityCenter(room.city),
    pricePerMonth: room.pricePerMonth,
    billsIncluded: room.billsIncluded,
    roomType: room.roomType,
    furnished: room.furnished,
    privateBathroom: room.privateBathroom,
    floor: room.floor,
    houseRooms: room.houseRooms,
    availableFrom: room.availableFrom,
    rules: room.rules,
    photos: room.photos.map(
      (photo, index): PublishPhoto => ({
        id: photo.publicId ?? `photo-${index}`,
        uri: photo.url,
        publicId: photo.publicId,
        url: photo.url,
        thumbUrl: photo.thumbUrl,
      }),
    ),
  };
}
