import Link from 'next/link';
import { Button } from '@/components/ui/button';

export default function NotFound() {
  return (
    <div className='flex flex-col items-center justify-center min-h-screen gap-4'>
      <p className='text-sm text-destructive font-medium'>Page not found</p>
      <p className='text-xs text-muted-foreground max-w-md text-center'>
        The page you&apos;re looking for doesn&apos;t exist or has been moved.
      </p>
      <Link href='/'>
        <Button variant='outline' size='sm'>
          Back to projects
        </Button>
      </Link>
    </div>
  );
}
