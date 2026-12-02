'use client';

import { useState } from 'react';
import { Button } from '@aakasa/ui';
import { GenerateTab } from './GenerateTab';
import { ValidateTab } from './ValidateTab';
import { PrivacyBanner } from './shared';

type Mode = 'generate' | 'validate';

/**
 * Everything typed or pasted here lives only in React state. There is no
 * fetch/XHR/beacon, no analytics call, and no localStorage/sessionStorage/
 * cookie/IndexedDB write anywhere in this tool.
 */
export function EnvFileTool() {
  const [mode, setMode] = useState<Mode>('generate');

  return (
    <div className="flex flex-col gap-5">
      <PrivacyBanner />

      <div className="flex gap-1.5" role="tablist" aria-label="Mode">
        <Button
          role="tab"
          aria-selected={mode === 'generate'}
          variant={mode === 'generate' ? 'primary' : 'secondary'}
          size="sm"
          onClick={() => setMode('generate')}
        >
          Generate
        </Button>
        <Button
          role="tab"
          aria-selected={mode === 'validate'}
          variant={mode === 'validate' ? 'primary' : 'secondary'}
          size="sm"
          onClick={() => setMode('validate')}
        >
          Validate
        </Button>
      </div>

      {/* Both tabs stay mounted so switching modes does not discard what was typed. */}
      <div role="tabpanel" hidden={mode !== 'generate'}>
        <GenerateTab />
      </div>
      <div role="tabpanel" hidden={mode !== 'validate'}>
        <ValidateTab />
      </div>
    </div>
  );
}
