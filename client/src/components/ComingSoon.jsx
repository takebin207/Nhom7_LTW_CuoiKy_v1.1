import PageHeader from './common/PageHeader';
import EmptyState from './common/EmptyState';

// trang tam, thanh vien phu trach thay bang trang that
const ComingSoon = ({ title, owner }) => (
  <>
    <PageHeader title={title} />
    <EmptyState title="Chức năng đang phát triển" description={owner ? `Phụ trách: ${owner}` : undefined} />
  </>
);

export default ComingSoon;
