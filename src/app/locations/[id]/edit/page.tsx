import { notFound } from 'next/navigation';
import { getLocationById } from '@/lib/actions/locations.actions';
import { getAllRooms } from '@/lib/actions/rooms.actions';
import { LocationForm } from '@/features/locations/infrastructure/ui/location-form';

export default async function EditLocationPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const [location, rooms] = await Promise.all([
    getLocationById(id),
    getAllRooms(),
  ]);

  if (!location) {
    notFound();
  }

  return (
    <div className="container mx-auto p-4 space-y-6 pb-24 md:pb-8 max-w-xl">
      <main className="bg-card/50 backdrop-blur-sm rounded-xl border p-6 shadow-sm">
        <LocationForm rooms={rooms} location={location} />
      </main>
    </div>
  );
}
