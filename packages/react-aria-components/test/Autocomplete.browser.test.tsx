/*
 * Copyright 2026 Adobe. All rights reserved.
 * This file is licensed to you under the Apache License, Version 2.0 (the "License");
 * you may not use this file except in compliance with the License. You may obtain a copy
 * of the License at http://www.apache.org/licenses/LICENSE-2.0
 *
 * Unless required by applicable law or agreed to in writing, software distributed under
 * the License is distributed on an "AS IS" BASIS, WITHOUT WARRANTIES OR REPRESENTATIONS
 * OF ANY KIND, either express or implied. See the License for the specific language
 * governing permissions and limitations under the License.
 */

// act() would flush the updates these tests need to stay pending.
/* oxlint-disable rsp-rules/act-events-test */

import {Autocomplete} from '../src/Autocomplete';
import {createRoot} from 'react-dom/client';
import {expect, it, vi} from 'vitest';
import {Input} from '../src/Input';
import {ListBox, ListBoxItem} from '../src/ListBox';
import React from 'react';
import {SearchField} from '../src/SearchField';

it('keeps virtual focus moving when arrow keys arrive faster than React can go idle', async () => {
  let container = document.body.appendChild(document.createElement('div'));
  let root = createRoot(container);
  let errors: unknown[] = [];
  let onError = (e: ErrorEvent) => {
    e.preventDefault();
    errors.push(e.error);
  };
  window.addEventListener('error', onError);

  root.render(
    <Autocomplete>
      <SearchField aria-label="Search">
        <Input />
      </SearchField>
      <ListBox aria-label="Items">
        {Array.from({length: 100}, (_, i) => (
          <ListBoxItem key={i}>{`Item ${i}`}</ListBoxItem>
        ))}
      </ListBox>
    </Autocomplete>
  );

  let input = await vi.waitFor(() => {
    let input = container.querySelector('input');
    expect(container.querySelectorAll('[role="option"]')).toHaveLength(100);
    return input!;
  });
  input.focus();

  // Only yield microtasks between keys, like a key repeat queued behind a slow render.
  // userEvent or timers would let React flush its pending updates and hide the bug.
  for (let i = 0; i < 80; i++) {
    input.dispatchEvent(
      new KeyboardEvent('keydown', {key: 'ArrowDown', bubbles: true, cancelable: true})
    );
    for (let tick = 0; tick < 20; tick++) {
      await Promise.resolve();
    }
  }

  expect(errors).toEqual([]);
  await vi.waitFor(() => {
    let active = document.getElementById(input.getAttribute('aria-activedescendant')!);
    expect(active?.textContent).toBe('Item 79');
  });

  window.removeEventListener('error', onError);
  root.unmount();
  container.remove();
});
