/*---------------------------------------------------------------------------------------------
 *  Copyright (c) Microsoft Corporation. All rights reserved.
 *  Licensed under the MIT License. See License.txt in the project root for license information.
 *--------------------------------------------------------------------------------------------*/

import assert from 'assert';
import { ensureNoDisposablesAreLeakedInTestSuite } from '../../../../../../base/test/common/utils.js';
import { CommandsRegistry } from '../../../../../../platform/commands/common/commands.js';
import { TerminalChatCommandId } from '../../browser/terminalChat.js';
import '../../browser/terminalChatActions.js';

suite('TerminalChatActions', () => {
	ensureNoDisposablesAreLeakedInTestSuite();

	test('registers the commands that the terminal tabs list and chat questions run', () => {
		assert.deepStrictEqual([
			!!CommandsRegistry.getCommand(TerminalChatCommandId.ViewHiddenChatTerminals),
			!!CommandsRegistry.getCommand(TerminalChatCommandId.FocusTerminalByExecutionId),
		], [true, true]);
	});
});
