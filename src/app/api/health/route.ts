export function GET() {
  return Response.json({ status: 'ok', application: 'artulo-website', framework: 'nextjs' }, { headers: { 'Cache-Control': 'no-store' } });
}
