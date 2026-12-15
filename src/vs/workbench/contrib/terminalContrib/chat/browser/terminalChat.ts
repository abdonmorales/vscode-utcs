/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Microsoft Corporation. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

import { localize } from '../../../../../nls.js';
import { RawContextKey } from '../../../../../platform/contextkey/common/contextkey.js';

export const enum TerminalChatCommandId {
	ViewHiddenChatTerminals = 'workbench.action.terminal.chat.viewHiddenChatTerminals',
	FocusTerminalByExecutionId = 'workbench.action.terminal.chat.focusTerminalByExecutionId',
}

/**
 * Context keys for terminals created by chat tool sessions. Keep in sync with
 * `TerminalContribContextKeyStrings` in terminalContribExports.ts, which the terminal view reads.
 */
export namespace TerminalChatContextKeys {
	/** Whether there are any chat terminals. */
	export const hasChatTerminals = new RawContextKey<boolean>('hasChatTerminals', false, localize('terminalHasChatTerminals', "Whether there are any chat terminals."));
	/** Whether there are any hidden chat terminals. */
	export const hasHiddenChatTerminals = new RawContextKey<boolean>('hasHiddenChatTerminals', false, localize('terminalHasHiddenChatTerminals', "Whether there are any hidden chat terminals."));
}
