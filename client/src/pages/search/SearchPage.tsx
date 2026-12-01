import { PageTitle } from '../../components/common/Card';
import { WorkerSearch } from '../../components/search/WorkerSearch';

export function SearchPage() {
  return (
    <>
      <PageTitle title="Find workers" subtitle="Filter by category, location, price and rating to find the right person." />
      <WorkerSearch />
    </>
  );
}
