import { Navigate, useSearchParams } from 'react-router-dom';

export function AnnualOrderRedirect() {
  const [params] = useSearchParams();
  const type = params.get('type');
  const known = ['enkeltmand', 'aps', 'holding'].includes(type ?? '');
  return <Navigate replace to={`/tilmelding?ydelse=aarsregnskab${known ? `&type=${type}` : ''}`} />;
}
