-- Zoom or Teams is open, in front or not
trigger("Meeting apps", function()
  return system.apps.running("us.zoom.xos") or system.apps.running("com.microsoft.teams2")
end)
