-- There has been no network for more than a minute
local since

trigger("A minute offline", function()
  if system.network.online then
    since = nil
    return false
  end
  local now = system.clock.uptime
  since = since or now
  return now - since >= 60
end)
