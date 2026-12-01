import { notFound } from 'next/navigation';
import Link from 'next/link';
import { ChevronLeft } from 'lucide-react';
import { getRoomById } from '@/lib/actions/rooms.actions';
import { RoomForm } from '@/features/rooms/infrastructure/ui/room-form';
import { Button } from '@/components/ui/button';

export default async function EditRoomPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const room = await getRoomById(id);

  if (!room) {
    notFound();
  }

  return (
    <div className="container mx-auto p-4 space-y-6 pb-24 md:pb-8 max-w-xl">
      <header className="flex items-center gap-2">
        <Link href="/rooms">
          <Button
            variant="ghost"
            size="icon"
            className="h-8 w-8 rounded-full"
            aria-label="Volver a ambientes"
          >
            <ChevronLeft className="h-4 w-4" />
          </Button>
        </Link>
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Editar Ambiente</h1>
          <p className="text-sm text-muted-foreground">{room.name}</p>
        </div>
      </header>

      <main className="bg-card/50 backdrop-blur-sm rounded-xl border p-6 shadow-sm">
        <RoomForm room={room} />
      </main>
    </div>
  );
}
