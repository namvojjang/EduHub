// 테마 정의는 @eduhub/ui로 옮겼다. shell 안의 기존 import 경로를 위해 다시 내보낸다.
import { eduhubCssVariablesResolver, eduhubTheme } from '@eduhub/ui';

export const theme = eduhubTheme;
export const cssVariablesResolver = eduhubCssVariablesResolver;
