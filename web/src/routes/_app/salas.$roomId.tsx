import { createFileRoute } from '@tanstack/react-router';
import { StudyRoomPage } from '@/features/community';

export const Route = createFileRoute('/_app/salas/$roomId')({
  component: StudyRoomRoute,
});

function StudyRoomRoute() {
  const { roomId } = Route.useParams();
  return <StudyRoomPage roomId={roomId} />;
}
