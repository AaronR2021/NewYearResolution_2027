import { requireOwner } from '../_shared/supabase.ts';
import { errorResponse, handleOptions, jsonResponse } from '../_shared/http.ts';

Deno.serve(async (req) => {
  const options = handleOptions(req);
  if (options) return options;

  const owner = await requireOwner(req);
  if (owner instanceof Response) return owner;

  const payload = await req.json() as { report_id?: string };
  if (!payload.report_id) {
    return errorResponse('report_id is required');
  }

  const { data: report } = await owner.service
    .from('monthly_reports')
    .select('*')
    .eq('id', payload.report_id)
    .eq('user_id', owner.user.id)
    .maybeSingle();

  if (!report || report.status !== 'awaiting_review' || !report.current_version_id) {
    return errorResponse('Only an awaiting-review report can be published', 409);
  }

  const { data: version } = await owner.service
    .from('monthly_report_versions')
    .select('*')
    .eq('id', report.current_version_id)
    .eq('report_id', report.id)
    .maybeSingle();

  if (!version) {
    return errorResponse('Current report version was not found', 404);
  }

  const downloaded = await owner.service.storage
    .from('monthly-reports-staging')
    .download(version.staging_storage_path);
  if (downloaded.error || !downloaded.data) {
    return errorResponse(downloaded.error?.message ?? 'Staging PDF was not found', 404);
  }

  const publishId = crypto.randomUUID();
  const publicPath = `${owner.user.id}/${report.id}/${version.id}/public-${publishId}.pdf`;
  const uploaded = await owner.service.storage
    .from('monthly-reports-public')
    .upload(publicPath, downloaded.data, {
      contentType: 'application/pdf',
      upsert: false,
      cacheControl: '60',
    });

  if (uploaded.error) {
    return errorResponse(uploaded.error.message, 500);
  }

  await owner.service
    .from('monthly_report_versions')
    .update({ public_storage_path: publicPath })
    .eq('id', version.id);

  const published = await owner.service
    .from('monthly_reports')
    .update({
      status: 'published',
      published_version_id: version.id,
      published_at: new Date().toISOString(),
    })
    .eq('id', report.id)
    .select('*')
    .single();

  if (published.error || !published.data) {
    return errorResponse(published.error?.message ?? 'Could not mark report published', 500);
  }

  return jsonResponse({ report: published.data, public_storage_path: publicPath });
});
