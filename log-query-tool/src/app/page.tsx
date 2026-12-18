'use client';

import { useCallback, useEffect, useState } from 'react';
import dayjs from 'dayjs';
import {
  Alert,
  Box,
  Button,
  Chip,
  CircularProgress,
  Container,
  Dialog,
  DialogContent,
  DialogTitle,
  Divider,
  FormControl,
  Grid,
  IconButton,
  InputAdornment,
  InputLabel,
  MenuItem,
  Paper,
  Select,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TablePagination,
  TableRow,
  TableSortLabel,
  TextField,
  Typography,
} from '@mui/material';
import CloseIcon from '@mui/icons-material/Close';
import SearchIcon from '@mui/icons-material/Search';
import RestartAltIcon from '@mui/icons-material/RestartAlt';
import DownloadIcon from '@mui/icons-material/Download';
import { useDebounce } from '@/hooks/useDebounce';

type LogLevel = 'debug' | 'info' | 'warn' | 'error' | 'fatal';

interface LogItem {
  _id: string;
  sessionId?: string;
  userId?: string;
  level: LogLevel | 'all';
  logContent: string;
  logTime: string;
}

interface ApiResult {
  isSuccess: boolean;
  data?: {
    list: LogItem[];
    total: number;
    page: number;
    pageSize: number;
  };
  message?: string;
}

type SortDir = 'asc' | 'desc';

interface Filters {
  keyword: string;
  sessionId: string;
  userId: string;
  level: string;
  startDate: string;
  endDate: string;
}

const DEFAULT_FILTERS: Filters = {
  keyword: '',
  sessionId: '',
  userId: '',
  level: 'all',
  startDate: '',
  endDate: '',
};

const LEVEL_COLOR: Record<
  string,
  'default' | 'primary' | 'success' | 'warning' | 'error'
> = {
  debug: 'default',
  info: 'primary',
  warn: 'warning',
  error: 'error',
  fatal: 'error',
  all: 'default',
};

const LEVEL_LABEL: Record<string, string> = {
  debug: 'DEBUG',
  info: 'INFO',
  warn: 'WARN',
  error: 'ERROR',
  fatal: 'FATAL',
  all: 'ALL',
};

function buildQuery(
  filters: Filters,
  page: number,
  pageSize: number,
  sortDir: SortDir
) {
  const params = new URLSearchParams();
  if (filters.keyword) params.set('keyword', filters.keyword);
  if (filters.sessionId) params.set('sessionId', filters.sessionId);
  if (filters.userId) params.set('userId', filters.userId);
  if (filters.level && filters.level !== 'all') params.set('level', filters.level);
  if (filters.startDate) params.set('startDate', filters.startDate);
  if (filters.endDate) params.set('endDate', filters.endDate);
  params.set('page', String(page));
  params.set('pageSize', String(pageSize));
  params.set('sortField', 'logTime');
  params.set('sortDir', sortDir);
  return params.toString();
}

export default function Home() {
  const [filters, setFilters] = useState<Filters>(DEFAULT_FILTERS);
  const [page, setPage] = useState(1);
  const [pageSize, setPageSize] = useState(20);
  const [sortDir, setSortDir] = useState<SortDir>('desc');
  const [list, setList] = useState<LogItem[]>([]);
  const [total, setTotal] = useState(0);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [detail, setDetail] = useState<LogItem | null>(null);

  const debouncedFilters = useDebounce(filters, 300);

  const fetchLogs = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const q = buildQuery(debouncedFilters, page, pageSize, sortDir);
      const res = await fetch(`/api/logs?${q}`);
      const json: ApiResult = await res.json();
      if (json.isSuccess && json.data) {
        setList(json.data.list);
        setTotal(json.data.total);
      } else {
        setError(json.message || '查询失败');
      }
    } catch (e: any) {
      setError(e?.message || '请求异常');
    } finally {
      setLoading(false);
    }
  }, [debouncedFilters, page, pageSize, sortDir]);

  useEffect(() => {
    fetchLogs();
  }, [fetchLogs]);

  const handleFilterChange =
    (key: keyof Filters) =>
    (
      e: React.ChangeEvent<
        HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement
      >
    ) => {
      setFilters((prev) => ({ ...prev, [key]: e.target.value }));
      setPage(1);
    };

  const handleReset = () => {
    setFilters(DEFAULT_FILTERS);
    setPage(1);
  };

  const handleSearch = () => {
    setPage(1);
    fetchLogs();
  };

  const handleExport = () => {
    const q = buildQuery(filters, 1, 50000, sortDir);
    const url = `/api/logs?${q}&export=1&format=csv`;
    window.open(url, '_blank');
  };

  const handleToggleSort = () => {
    setSortDir((d) => (d === 'desc' ? 'asc' : 'desc'));
  };

  const tableEmpty = !loading && list.length === 0;

  return (
    <Container maxWidth="xl" sx={{ py: 3 }}>
      {/* 顶部标题 */}
      <Stack direction="row" spacing={2} sx={{ mb: 2, alignItems: 'center' }}>
        <Box sx={{ flexGrow: 1 }}>
          <Typography variant="h5" fontWeight={600}>
            📋 日志查询工具
          </Typography>
          <Typography variant="body2" color="text.secondary">
            Log Query Tool · MongoDB · Next.js SSR · React MUI
          </Typography>
        </Box>
        <Button
          variant="outlined"
          startIcon={<DownloadIcon />}
          onClick={handleExport}
          size="small"
        >
          导出 CSV
        </Button>
      </Stack>

      {/* 搜索面板 */}
      <Paper elevation={2} sx={{ p: 2, mb: 2 }}>
        <Grid container spacing={2} alignItems="center">
          <Grid item xs={12} sm={6} md={4} lg={3}>
            <TextField
              fullWidth
              size="small"
              label="关键词"
              placeholder="logContent / sessionId / userId 模糊匹配"
              value={filters.keyword}
              onChange={handleFilterChange('keyword')}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchIcon fontSize="small" />
                  </InputAdornment>
                ),
              }}
            />
          </Grid>

          <Grid item xs={6} sm={3} md={2}>
            <TextField
              fullWidth
              size="small"
              label="sessionId"
              value={filters.sessionId}
              onChange={handleFilterChange('sessionId')}
            />
          </Grid>

          <Grid item xs={6} sm={3} md={2}>
            <TextField
              fullWidth
              size="small"
              label="userId"
              value={filters.userId}
              onChange={handleFilterChange('userId')}
            />
          </Grid>

          <Grid item xs={6} sm={3} md={2}>
            <FormControl fullWidth size="small">
              <InputLabel>日志级别</InputLabel>
              <Select
                label="日志级别"
                value={filters.level}
                onChange={handleFilterChange('level') as any}
              >
                <MenuItem value="all">全部</MenuItem>
                <MenuItem value="debug">DEBUG</MenuItem>
                <MenuItem value="info">INFO</MenuItem>
                <MenuItem value="warn">WARN</MenuItem>
                <MenuItem value="error">ERROR</MenuItem>
                <MenuItem value="fatal">FATAL</MenuItem>
              </Select>
            </FormControl>
          </Grid>

          <Grid item xs={12} sm={6} md={4}>
            <Stack direction="row" spacing={1}>
              <TextField
                fullWidth
                size="small"
                label="开始时间"
                type="datetime-local"
                value={filters.startDate}
                onChange={handleFilterChange('startDate')}
                InputLabelProps={{ shrink: true }}
              />
              <TextField
                fullWidth
                size="small"
                label="结束时间"
                type="datetime-local"
                value={filters.endDate}
                onChange={handleFilterChange('endDate')}
                InputLabelProps={{ shrink: true }}
              />
            </Stack>
          </Grid>

          <Grid item xs={12} md={4}>
            <Stack
              direction="row"
              spacing={1}
              sx={{ justifyContent: 'flex-end' }}
            >
              <Button
                variant="contained"
                startIcon={<SearchIcon />}
                onClick={handleSearch}
                size="small"
              >
                查询
              </Button>
              <Button
                variant="outlined"
                startIcon={<RestartAltIcon />}
                onClick={handleReset}
                size="small"
              >
                重置
              </Button>
            </Stack>
          </Grid>
        </Grid>
      </Paper>

      {error && (
        <Alert severity="error" sx={{ mb: 2 }}>
          {error}
        </Alert>
      )}

      {/* 表格 */}
      <Paper elevation={2}>
        <TableContainer sx={{ maxHeight: '60vh' }}>
          <Table stickyHeader size="small">
            <TableHead>
              <TableRow>
                <TableCell sx={{ width: 180 }}>
                  <TableSortLabel
                    active
                    direction={sortDir}
                    onClick={handleToggleSort}
                  >
                    时间
                  </TableSortLabel>
                </TableCell>
                <TableCell sx={{ width: 90 }}>级别</TableCell>
                <TableCell sx={{ width: 160 }}>sessionId</TableCell>
                <TableCell sx={{ width: 160 }}>userId</TableCell>
                <TableCell>日志内容</TableCell>
              </TableRow>
            </TableHead>
            <TableBody>
              {loading ? (
                <TableRow>
                  <TableCell colSpan={5} align="center" sx={{ py: 6 }}>
                    <CircularProgress size={32} />
                    <Box component="div" sx={{ mt: 1, color: 'text.secondary' }}>
                      加载中...
                    </Box>
                  </TableCell>
                </TableRow>
              ) : tableEmpty ? (
                <TableRow>
                  <TableCell colSpan={5} align="center" sx={{ py: 6 }}>
                    暂无数据
                  </TableCell>
                </TableRow>
              ) : (
                list.map((row) => (
                  <TableRow
                    key={row._id}
                    hover
                    sx={{ cursor: 'pointer' }}
                    onClick={() => setDetail(row)}
                  >
                    <TableCell
                      sx={{
                        fontFamily:
                          'ui-monospace, SFMono-Regular, Menlo, monospace',
                      }}
                    >
                      {dayjs(row.logTime).format('YYYY-MM-DD HH:mm:ss.SSS')}
                    </TableCell>
                    <TableCell>
                      <Chip
                        size="small"
                        label={LEVEL_LABEL[row.level] || row.level}
                        color={LEVEL_COLOR[row.level] || 'default'}
                        variant="outlined"
                      />
                    </TableCell>
                    <TableCell
                      sx={{
                        fontFamily:
                          'ui-monospace, SFMono-Regular, Menlo, monospace',
                        fontSize: 12,
                      }}
                    >
                      {row.sessionId || (
                        <span style={{ color: '#bbb' }}>-</span>
                      )}
                    </TableCell>
                    <TableCell
                      sx={{
                        fontFamily:
                          'ui-monospace, SFMono-Regular, Menlo, monospace',
                        fontSize: 12,
                      }}
                    >
                      {row.userId || <span style={{ color: '#bbb' }}>-</span>}
                    </TableCell>
                    <TableCell
                      sx={{
                        maxWidth: 600,
                        whiteSpace: 'nowrap',
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                      }}
                      title={row.logContent}
                    >
                      {row.logContent}
                    </TableCell>
                  </TableRow>
                ))
              )}
            </TableBody>
          </Table>
        </TableContainer>

        <Divider />

        <TablePagination
          component="div"
          count={total}
          page={page - 1}
          onPageChange={(_, p) => setPage(p + 1)}
          rowsPerPage={pageSize}
          onRowsPerPageChange={(e) => {
            setPageSize(parseInt(e.target.value, 10));
            setPage(1);
          }}
          rowsPerPageOptions={[10, 20, 50, 100]}
          labelDisplayedRows={({ from, to, count }) =>
            `${from}–${to} / 共 ${count}`
          }
        />
      </Paper>

      {/* 详情弹窗 */}
      <Dialog
        open={!!detail}
        onClose={() => setDetail(null)}
        maxWidth="md"
        fullWidth
      >
        <DialogTitle
          sx={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }}
        >
          <span>日志详情</span>
          <IconButton onClick={() => setDetail(null)} size="small">
            <CloseIcon />
          </IconButton>
        </DialogTitle>
        <DialogContent>
          {detail && (
            <Stack spacing={1} sx={{ pt: 1 }}>
              <KV
                label="级别"
                value={LEVEL_LABEL[detail.level] || detail.level}
              />
              <KV
                label="时间"
                value={dayjs(detail.logTime).format(
                  'YYYY-MM-DD HH:mm:ss.SSS Z'
                )}
              />
              <KV label="sessionId" value={detail.sessionId || '-'} />
              <KV label="userId" value={detail.userId || '-'} />
              <KV label="_id" value={detail._id} />
              <Box sx={{ mt: 1 }}>
                <Typography variant="subtitle2" color="text.secondary">
                  日志内容
                </Typography>
                <Paper
                  variant="outlined"
                  sx={{
                    mt: 1,
                    p: 2,
                    fontFamily:
                      'ui-monospace, SFMono-Regular, Menlo, monospace',
                    fontSize: 12,
                    whiteSpace: 'pre-wrap',
                    wordBreak: 'break-all',
                    maxHeight: 360,
                    overflow: 'auto',
                    bgcolor: '#fafafa',
                  }}
                >
                  {detail.logContent}
                </Paper>
              </Box>
            </Stack>
          )}
        </DialogContent>
      </Dialog>
    </Container>
  );
}

function KV({ label, value }: { label: string; value: string }) {
  return (
    <Box sx={{ display: 'flex', gap: 2 }}>
      <Typography
        variant="subtitle2"
        color="text.secondary"
        sx={{ width: 100, flexShrink: 0 }}
      >
        {label}
      </Typography>
      <Typography
        variant="body2"
        sx={{
          fontFamily: 'ui-monospace, SFMono-Regular, Menlo, monospace',
          fontSize: 12,
          wordBreak: 'break-all',
        }}
      >
        {value}
      </Typography>
    </Box>
  );
}
