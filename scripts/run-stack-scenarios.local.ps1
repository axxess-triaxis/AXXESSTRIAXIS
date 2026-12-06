# Runs the five stack scenarios against staging. Run this yourself in your own terminal.
# The two secrets are typed in hidden and live only in this PowerShell process; nothing is printed or saved.
$ErrorActionPreference = "Stop"
Set-Location "C:\Users\Sudipta Sarmah\wt\axxess-stack-page"

$env:AWS_PROFILE = "axxess-triaxis"
$account = aws sts get-caller-identity --profile axxess-triaxis --query Account --output text
if (-not $account) { throw "AWS sign-in expired. Run: aws login --profile axxess-triaxis --region ap-southeast-2 --remote" }

$env:STACK_AXXESS_URL = "https://staging.triaxisventures.com"
$env:STACK_BUS_ARN = "arn:aws:events:ap-southeast-2:${account}:event-bus/still-staging"
$env:STACK_ADAPTER_FAILURE_QUEUE_URL = "https://sqs.ap-southeast-2.amazonaws.com/$account/still-staging-AdapterFailureQueue-uyEH1xLwIzsH"
$env:STACK_CALLISMATIC_FUNCTION = "callismatic-staging-AppFunction-PtzRmGhxmEE2"
$env:STACK_OMNIDAMUS_FUNCTION = "omnidamus-staging-OmnidamusFunction-yWdnJgGudVs0"
$env:STACK_OMNIDAMUS_SMS_TOPIC_ARN = "arn:aws:sns:ap-southeast-2:${account}:omnidamus-staging-SmsInboundTopic-L7ETNKeq5QsW"

# Reads each value from the clipboard (pasting into a hidden prompt doesn't work in every terminal),
# then clears the clipboard. Nothing is shown on screen.
function Read-FromClipboard([string]$what) {
  Read-Host "Copy the $what in AWS, then come back here and press Enter" | Out-Null
  $value = ((Get-Clipboard -Raw) -as [string])
  if ($value) { $value = $value.Trim() }
  Set-Clipboard -Value " "
  Write-Host "  Got $($value.Length) characters, clipboard cleared."
  $value
}
$env:STACK_CALLISMATIC_ADMIN_KEY = Read-FromClipboard "1 of 2: ADMIN_API_KEY value (AppSecret-lnHgbOiiycs5, us-east-1)"
$env:VERCEL_AUTOMATION_BYPASS_SECRET = Read-FromClipboard "2 of 2: bypass secret value (AxxessBypassSecret-XHSaS9bbWQoL, ap-southeast-2)"

# Catch a wrong paste before anything runs. Lengths only; the values are never printed.
$bypass = $env:VERCEL_AUTOMATION_BYPASS_SECRET
$admin = $env:STACK_CALLISMATIC_ADMIN_KEY
if ($bypass.Length -ne 32 -or $bypass -match '\s') { Remove-Item Env:VERCEL_AUTOMATION_BYPASS_SECRET, Env:STACK_CALLISMATIC_ADMIN_KEY; throw "The bypass secret should be 32 characters with no spaces; got $($bypass.Length). Copy just the value and try again." }
if ($admin.Length -lt 20 -or $admin.Length -gt 100 -or $admin -match '\s') { Remove-Item Env:VERCEL_AUTOMATION_BYPASS_SECRET, Env:STACK_CALLISMATIC_ADMIN_KEY; throw "The admin key looks wrong ($($admin.Length) characters). Copy only the ADMIN_API_KEY value and try again." }
Remove-Variable bypass, admin

$env:Path = "C:\Program Files\nodejs;$env:Path"
try {
  & "C:\Program Files\nodejs\node.exe" node_modules\@playwright\test\cli.js test --config playwright.stack.config.ts --reporter=list --retries=1 2>&1 | Tee-Object -FilePath "$env:TEMP\stack-run.log"
} finally {
  Remove-Item Env:VERCEL_AUTOMATION_BYPASS_SECRET, Env:STACK_CALLISMATIC_ADMIN_KEY -ErrorAction SilentlyContinue
}
Write-Host "Log saved to $env:TEMP\stack-run.log"
