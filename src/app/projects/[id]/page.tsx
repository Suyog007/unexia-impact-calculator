'use client';

import { useState, useEffect, use } from 'react';
import { notFound } from 'next/navigation';
import { getLocalProject } from '@/lib/local-projects';
import { ProjectDetailClient } from './client';
import type { ProjectData } from '@/lib/types';

export default function ProjectPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = use(params);
  const [project, setProject] = useState<ProjectData | null>(null);
  const [loaded, setLoaded] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect -- hydrate from localStorage on mount
    setProject(getLocalProject(id));
    setLoaded(true);
  }, [id]);

  if (!loaded) {
    return (
      <div className='flex items-center justify-center min-h-screen'>
        <span className='text-sm text-muted-foreground'>Loading...</span>
      </div>
    );
  }

  if (!project) {
    notFound();
  }

  return <ProjectDetailClient project={project} />;
}
