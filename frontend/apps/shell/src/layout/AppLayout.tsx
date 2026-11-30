import {
  ActionIcon,
  AppShell,
  Avatar,
  Box,
  Burger,
  Divider,
  Group,
  Menu,
  NavLink,
  Stack,
  Text,
  TextInput,
  ThemeIcon,
  UnstyledButton,
  useComputedColorScheme,
  useMantineColorScheme,
} from '@mantine/core';
import { useDisclosure } from '@mantine/hooks';
import { ICON } from '@eduhub/ui';
import {
  IconBooks,
  IconHistory,
  IconLogout,
  IconMoon,
  IconSchool,
  IconSearch,
  IconSettings,
  IconSun,
} from '@tabler/icons-react';
import { useEffect, useState } from 'react';
import type { FormEvent, ReactNode } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext';

const NAVBAR_ID = 'app-navbar';

// 로그인 후 화면의 뼈대: 헤더(로고·검색·테마·사용자) + 좌측 내비 + 안내 카드. 보호 라우트 안에서만 그려진다(D-06).
export function AppLayout({ children }: { children: ReactNode }) {
  const [opened, { toggle, close }] = useDisclosure();
  const { pathname, search } = useLocation();
  const navigate = useNavigate();
  const { setColorScheme } = useMantineColorScheme();
  const computed = useComputedColorScheme('light');
  const { user, logout } = useAuth();
  const isAdmin = user?.role === 'ADMIN';
  const roleLabel = isAdmin ? '관리자' : '사원';

  // 현재 URL의 keyword와 검색 입력을 맞춘다.
  const urlKeyword = new URLSearchParams(search).get('keyword') ?? '';
  const [keyword, setKeyword] = useState(urlKeyword);
  useEffect(() => {
    setKeyword(urlKeyword);
  }, [urlKeyword]);

  const handleSearch = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = keyword.trim();
    setKeyword(trimmed);
    navigate(trimmed ? `/?keyword=${encodeURIComponent(trimmed)}` : '/');
    close();
  };

  const courseActive = pathname === '/' || pathname.startsWith('/courses');
  const adminActive = pathname.startsWith('/admin');

  return (
    <AppShell
      header={{ height: 64 }}
      navbar={{ width: 248, breakpoint: 'sm', collapsed: { mobile: !opened } }}
      padding={0} // 본문 여백은 아래 Main 안쪽 Box가 28/32/32/32(모바일 16)로 준다
    >
      <AppShell.Header>
        <Group h="100%" px="lg" wrap="nowrap" justify="space-between" gap="md">
          <Group wrap="nowrap" gap="sm">
            <Burger
              opened={opened}
              onClick={toggle}
              hiddenFrom="sm"
              size="sm"
              aria-label={opened ? '메뉴 닫기' : '메뉴 열기'}
              aria-expanded={opened}
              aria-controls={NAVBAR_ID}
            />
            <UnstyledButton component={Link} to="/" aria-label="EduHub 홈">
              <Group gap="xs" wrap="nowrap">
                <ThemeIcon
                  size={34}
                  radius="md"
                  variant="gradient"
                  gradient={{ from: 'indigo', to: 'cyan' }}
                >
                  <IconSchool size={ICON.lg} stroke={ICON.stroke} />
                </ThemeIcon>
                <Stack gap={0} visibleFrom="xs">
                  <Text fz={17} fw={800} lh={1.2}>
                    EduHub
                  </Text>
                  <Text fz={11} c="dimmed" lh={1.2}>
                    사내 교육 플랫폼
                  </Text>
                </Stack>
              </Group>
            </UnstyledButton>
          </Group>

          <form
            onSubmit={handleSearch}
            role="search"
            aria-label="과정 검색"
            style={{ flex: 1, maxWidth: 420, minWidth: 0 }}
          >
            <TextInput
              variant="filled"
              placeholder="과정명으로 검색"
              aria-label="과정명으로 검색"
              leftSection={<IconSearch size={ICON.sm} stroke={ICON.stroke} />}
              value={keyword}
              onChange={(e) => setKeyword(e.currentTarget.value)}
            />
          </form>

          <Group wrap="nowrap" gap="sm">
            <ActionIcon
              variant="subtle"
              color="gray"
              size="lg"
              aria-label="화면 테마 전환"
              onClick={() => setColorScheme(computed === 'dark' ? 'light' : 'dark')}
            >
              {computed === 'dark' ? (
                <IconSun size={ICON.md} stroke={ICON.stroke} />
              ) : (
                <IconMoon size={ICON.md} stroke={ICON.stroke} />
              )}
            </ActionIcon>
            {user && (
              <>
                <Divider orientation="vertical" h={24} my="auto" aria-hidden />
                <Menu position="bottom-end" withinPortal>
                  <Menu.Target>
                    <UnstyledButton aria-label="사용자 메뉴">
                      <Group gap="xs" wrap="nowrap">
                        <Avatar radius="xl" size={34} color="indigo">
                          {user.name?.charAt(0)}
                        </Avatar>
                        <Stack gap={0} visibleFrom="sm">
                          <Text fz={13} fw={600} lh={1.3}>
                            {user.name}
                          </Text>
                          <Text fz={11} c="dimmed" lh={1.3}>
                            {roleLabel}
                          </Text>
                        </Stack>
                      </Group>
                    </UnstyledButton>
                  </Menu.Target>
                  <Menu.Dropdown>
                    <Menu.Label>{user.name}</Menu.Label>
                    <Menu.Label>사번 {user.employeeNo}</Menu.Label>
                    <Menu.Label>{roleLabel}</Menu.Label>
                    <Menu.Divider />
                    <Menu.Item
                      leftSection={<IconLogout size={ICON.sm} stroke={ICON.stroke} />}
                      onClick={logout}
                    >
                      로그아웃
                    </Menu.Item>
                  </Menu.Dropdown>
                </Menu>
              </>
            )}
          </Group>
        </Group>
      </AppShell.Header>

      <AppShell.Navbar py="md" px="sm" id={NAVBAR_ID}>
        <Stack gap={4} h="100%">
          <Text fz="xs" fw={600} c="dimmed" mb="xs" px="sm">
            학습
          </Text>
          <NavLink
            component={Link}
            to="/"
            label="교육과정"
            leftSection={<IconBooks size={ICON.md} stroke={ICON.stroke} />}
            active={courseActive}
            onClick={close}
          />
          <NavLink
            component={Link}
            to="/my/enrollments"
            label="내 신청 내역"
            leftSection={<IconHistory size={ICON.md} stroke={ICON.stroke} />}
            active={pathname === '/my/enrollments'}
            onClick={close}
          />
          {isAdmin && (
            <>
              <Text fz="xs" fw={600} c="dimmed" mt="lg" mb="xs" px="sm">
                관리
              </Text>
              <NavLink
                component={Link}
                to="/admin/courses"
                label="과정 관리"
                leftSection={<IconSettings size={ICON.md} stroke={ICON.stroke} />}
                active={adminActive}
                onClick={close}
              />
            </>
          )}
          <Box
            data-testid="nav-guide-card"
            mt="auto"
            p="md"
            style={{
              borderRadius: 'var(--mantine-radius-md)',
              background:
                'linear-gradient(135deg, var(--eduhub-cover-dev-a), var(--eduhub-cover-dev-b))',
            }}
          >
            <Text fz={13} fw={700}>
              대기 자동 승급
            </Text>
            <Text fz="xs" c="dimmed" mt={4}>
              정원이 차면 대기로 등록되고, 자리가 나면 자동으로 확정됩니다.
            </Text>
          </Box>
        </Stack>
      </AppShell.Navbar>

      <AppShell.Main bg="light-dark(var(--mantine-color-gray-0), var(--mantine-color-dark-8))">
        {/* 본문 여백: 위 28(시안 값, 테마 키 없음)·아래 xl 32·좌우 xl 32(모바일 md 16), 최대 폭 1200 */}
        <Box maw={1200} mx="auto" pt={28} pb="xl" px={{ base: 'md', sm: 'xl' }}>
          {children}
        </Box>
      </AppShell.Main>
    </AppShell>
  );
}
