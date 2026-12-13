import { createFileRoute } from '@tanstack/react-router';
import { PostPage } from '@/features/community';

export const Route = createFileRoute('/_app/comunidade/$postId')({
  component: PostRoute,
});

function PostRoute() {
  const { postId } = Route.useParams();
  return <PostPage postId={postId} />;
}
