# frozen_string_literal: true

# /log-book/ shows the current year. Older years (up to 10, matching Stats)
# are generated as /log-book/YYYY/.
Jekyll::Hooks.register :site, :post_read do |site|
  source = site.pages.find { |page| page.data["logs"] }
  next unless source

  current_year = site.time.year
  source.data["log_year"] = current_year

  (1..9).each do |offset|
    year = current_year - offset
    page = Jekyll::PageWithoutAFile.new(site, site.source, File.join("log-book", year.to_s), "index.html")
    page.data = source.data.dup
    page.data["permalink"] = "/log-book/#{year}/"
    page.data["log_year"] = year
    page.content = source.content
    site.pages << page
  end
end
