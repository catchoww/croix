'use client';

import { useRouter } from 'next/navigation';

export function CaseMoulinette({ cochee }: { cochee: boolean }) {
  const router = useRouter();

  return (
    <label className="flex h-11 items-center gap-3 self-start">
      <input
        type="checkbox"
        defaultChecked={cochee}
        onChange={(event) =>
          router.replace(
            event.target.checked
              ? '/progression?discipline=VOIE&moulinette=1'
              : '/progression?discipline=VOIE',
            { scroll: false },
          )
        }
        className="size-5 accent-accent"
      />
      Compter la moulinette
    </label>
  );
}
