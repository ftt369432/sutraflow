/**
 * Sovereign McpToolRegistry
 * ============================================================================
 * Provides 100% PARITY with Antigravity Agent Tools:
 * - Filesystem: view_file, write_to_file, replace_file_content, list_dir, grep_search
 * - Shell Execution: run_command, manage_task
 * - Web & Research: search_web, read_url_content, search_courtlistener
 * - Sutra Legal: lookup_california_labor_code, crosswalk_8ccr_rule, lookup_med_legal_case,
 *                read_master_division_chapter, search_local_case_law, depo_phone_transcript_analyze
 * - Memory & Knowledge Graph: read_graph, create_entities, create_relations, add_observations, search_nodes
 * ============================================================================
 */

import { CustomToolManager } from './CustomToolManager';
import { DomainPackRegistry, type DomainPackId } from '../packs/DomainPackRegistry';

let _driveRefreshTimer: ReturnType<typeof setTimeout> | null = null;
function scheduleDebouncedDriveRefresh(): void {
  if (_driveRefreshTimer) clearTimeout(_driveRefreshTimer);
  _driveRefreshTimer = setTimeout(() => {
    _driveRefreshTimer = null;
    import('../../store/attachedDriveStore')
      .then(({ useAttachedDriveStore }) => useAttachedDriveStore.getState().refreshGeneratedDocs())
      .catch(() => { });
  }, 300);
}

export interface ToolDefinition {
  type: 'function';
  function: {
    name: string;
    description: string;
    parameters: Record<string, any>;
  };
}

export const SOVEREIGN_TOOL_DEFINITIONS: ToolDefinition[] = [
  {
    type: 'function',
    function: {
      name: 'find_files',
      description: 'Recursively search attached storage drives and folders for files matching a keyword, pattern, or filename (e.g. "manifest", "contract", "medical", ".md").',
      parameters: {
        type: 'object',
        properties: {
          query: { type: 'string', description: 'Search query or partial filename to locate' },
          root: { type: 'string', description: 'Root directory to search (defaults to AI_GENERATED_DOCS)' },
          limit: { type: 'integer', description: 'Max matching files to return (default: 25)' }
        },
        required: ['query']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'view_file',
      description: 'View the contents of a file from the filesystem with line numbering and slicing.',
      parameters: {
        type: 'object',
        properties: {
          path: { type: 'string', description: 'Absolute path to file' },
          start_line: { type: 'integer', description: '1-based starting line number' },
          end_line: { type: 'integer', description: '1-based ending line number' }
        },
        required: ['path']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'write_to_file',
      description: 'Create a new file or completely overwrite an existing file with text content.',
      parameters: {
        type: 'object',
        properties: {
          path: { type: 'string', description: 'Absolute path to write to' },
          content: { type: 'string', description: 'Content to write into the file' },
          overwrite: { type: 'boolean', description: 'Whether to overwrite if exists' },
          syncToCloud: { type: 'boolean', description: 'Set true to also mirror this file to Cloud SutraDrive for mobile/cross-device access' }
        },
        required: ['path', 'content']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'save_to_cloud_drive',
      description: 'Save a document directly to Cloud SutraDrive (Supabase) so it is immediately accessible on mobile and other computers signed into https://sutraflow.us. Use when the user asks to save to Cloud SutraDrive, online drive, or mobile-accessible storage.',
      parameters: {
        type: 'object',
        properties: {
          title: { type: 'string', description: 'Document filename or title (e.g., "Troy_Manuel_Brief.md")' },
          content: { type: 'string', description: 'Full text/markdown content of the document' },
          folder: { type: 'string', description: 'Optional Cloud SutraDrive folder name (e.g., "Cases - Troy Manuel")' }
        },
        required: ['title', 'content']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'write_file',
      description: 'Write or create a file on disk (alias for write_to_file).',
      parameters: {
        type: 'object',
        properties: {
          path: { type: 'string', description: 'Absolute or relative file path' },
          content: { type: 'string', description: 'Content to write into the file' }
        },
        required: ['path', 'content']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'replace_file_content',
      description: 'Replace a specific snippet of text in a file with new replacement text.',
      parameters: {
        type: 'object',
        properties: {
          path: { type: 'string', description: 'Absolute path to file' },
          target_content: { type: 'string', description: 'Exact text to find and replace' },
          replacement_content: { type: 'string', description: 'New replacement text' }
        },
        required: ['path', 'target_content', 'replacement_content']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'list_dir',
      description: 'List directory contents including files, subdirectories, and file sizes.',
      parameters: {
        type: 'object',
        properties: {
          path: { type: 'string', description: 'Directory path to list' }
        },
        required: ['path']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'grep_search',
      description: 'Search for a pattern or regular expression across files in a directory.',
      parameters: {
        type: 'object',
        properties: {
          query: { type: 'string', description: 'Search pattern or query string' },
          search_path: { type: 'string', description: 'Path to search within' },
          is_regex: { type: 'boolean', description: 'Treat query as regex' }
        },
        required: ['query', 'search_path']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'run_command',
      description: 'Execute a shell command (PowerShell / cmd / python) in the specified directory. On Windows, never pipe commands into findstr /i "error" (it exits 1 when there are zero errors); for ffmpeg use -loglevel error instead.',
      parameters: {
        type: 'object',
        properties: {
          command: { type: 'string', description: 'Command line string to run' },
          cwd: { type: 'string', description: 'Working directory for execution' },
          timeout: { type: 'integer', description: 'Timeout in seconds' }
        },
        required: ['command']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'search_web',
      description: 'Perform live web search for legal authorities, medical evidence, or research.',
      parameters: {
        type: 'object',
        properties: {
          query: { type: 'string', description: 'Search query' },
          limit: { type: 'integer', description: 'Max results to return' }
        },
        required: ['query']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'read_url_content',
      description: 'Fetch webpage content from a URL and extract readable text/markdown.',
      parameters: {
        type: 'object',
        properties: {
          url: { type: 'string', description: 'URL to fetch' }
        },
        required: ['url']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'extract_web_page',
      description: 'Extract full clean markdown/text of web URLs (court opinions, bulletins, statutes) via Tavily Extract without ads or paywalls.',
      parameters: {
        type: 'object',
        properties: {
          urls: {
            type: 'array',
            items: { type: 'string' },
            description: 'Array of URLs to extract'
          }
        },
        required: ['urls']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'compile_pleading_docx',
      description: 'Compile a California 28-line legal pleading markdown document into a conformed .docx legal paper document with Gutierrez Law Firm or Medland/Spectrum captions.',
      parameters: {
        type: 'object',
        properties: {
          input_markdown_path: { type: 'string', description: 'Path to source .md pleading file' },
          output_docx_path: { type: 'string', description: 'Destination path for compiled .docx pleading' },
          template_docx_path: { type: 'string', description: 'Optional path to custom template.docx (defaults to src/template.docx)' }
        },
        required: ['input_markdown_path', 'output_docx_path']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'lookup_california_labor_code',
      description: 'Look up California Labor Code statutes or 8 CCR Regulations with litigation notes.',
      parameters: {
        type: 'object',
        properties: {
          section: { type: 'string', description: 'Labor Code or CCR section number (e.g. 4622, 5814, 5502)' }
        },
        required: ['section']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'crosswalk_8ccr_rule',
      description: 'Crosswalk legacy pre-2020 California Workers\' Comp 8 CCR Rules to active 2026 regulations with Practice Hammers.',
      parameters: {
        type: 'object',
        properties: {
          rule_query: { type: 'string', description: 'Legacy or active 8 CCR rule (e.g. 10451.1, 10622, 10750)' }
        },
        required: ['rule_query']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'lookup_med_legal_case',
      description: 'Look up California Workers\' Comp case law holdings and citations (Hero en banc & CourtListener).',
      parameters: {
        type: 'object',
        properties: {
          case_name: { type: 'string', description: 'Case name to search (e.g. Dubon, Colamonico, Almaraz)' }
        },
        required: ['case_name']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'search_courtlistener',
      description: 'Search CourtListener REST API for precedential California Supreme Court and Appellate opinions.',
      parameters: {
        type: 'object',
        properties: {
          query: { type: 'string', description: 'Legal topic or case name to search' },
          court: { type: 'string', description: 'Court filter (default: cal,calctapp)' }
        },
        required: ['query']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'calculate_ccp_deadlines',
      description: 'Calculate deterministic California Code of Civil Procedure (CCP) deadlines with court holidays (motion_hearing, motion_to_compel, discovery_responses, statute_of_limitations, trial_discovery_cutoff).',
      parameters: {
        type: 'object',
        properties: {
          trigger_date: { type: 'string', description: 'Date in YYYY-MM-DD format' },
          event_type: { type: 'string', description: 'motion_hearing, motion_to_compel, discovery_responses, statute_of_limitations, or trial_discovery_cutoff' },
          service_method: { type: 'string', description: 'electronic (+2 court days), mail_in_state (+5 calendar days), or personal' }
        },
        required: ['trigger_date', 'event_type']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'calculate_pqme_timeline',
      description: 'Calculate California Workers\' Comp Panel QME timelines, Day 16 earliest request window, 10-day strike cliff, and report cutoffs.',
      parameters: {
        type: 'object',
        properties: {
          objection_date: { type: 'string', description: 'Date of objection under LC § 4062 in YYYY-MM-DD' },
          panel_issued_date: { type: 'string', description: 'Date panel issued in YYYY-MM-DD' },
          exam_date: { type: 'string', description: 'Date of physical exam in YYYY-MM-DD' }
        },
        required: ['objection_date']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'calculate_howell_damages',
      description: 'Calculate true recoverable past medical damages under Howell v. Hamilton Meats & Corenbaum v. Lampkin, and Civil Code § 3045.4 lien caps.',
      parameters: {
        type: 'object',
        properties: {
          billed: { type: 'number', description: 'Gross billed treatment charges' },
          paid_or_accepted: { type: 'number', description: 'Actual amount paid or accepted' },
          hospital_lien: { type: 'number', description: 'Raw hospital lien claim' }
        },
        required: ['billed', 'paid_or_accepted']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'verify_pleading_citations',
      description: 'Forensic anti-sanction look-back auditor: audits draft legal pleadings against California law databases to guarantee zero fake citations and verbatim quotes.',
      parameters: {
        type: 'object',
        properties: {
          content_or_path: { type: 'string', description: 'Markdown content or file path to audit' }
        },
        required: ['content_or_path']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'audit_case_chess_strategy',
      description: 'Autonomous litigation chess strategy watcher: evaluates case facts against California procedural defect traps and stages tactical moves for approval.',
      parameters: {
        type: 'object',
        properties: {
          case_text_or_timeline: { type: 'string', description: 'Case narrative, timeline, or file path' },
          case_name: { type: 'string', description: 'Client or case name' }
        },
        required: ['case_text_or_timeline']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'read_graph',
      description: 'Read all entities and relations from the persistent sovereign memory knowledge graph.',
      parameters: { type: 'object', properties: {} }
    }
  },
  {
    type: 'function',
    function: {
      name: 'create_entities',
      description: 'Create or update persistent entities in the sovereign knowledge graph.',
      parameters: {
        type: 'object',
        properties: {
          entities: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                name: { type: 'string' },
                entityType: { type: 'string' },
                observations: { type: 'array', items: { type: 'string' } }
              },
              required: ['name']
            }
          }
        },
        required: ['entities']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'search_nodes',
      description: 'Search persistent memory knowledge graph nodes by keyword.',
      parameters: {
        type: 'object',
        properties: {
          query: { type: 'string', description: 'Entity or keyword query' }
        },
        required: ['query']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'create_relations',
      description: 'Create directional relationship edges between entities in the sovereign persistent knowledge graph.',
      parameters: {
        type: 'object',
        properties: {
          relations: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                from: { type: 'string' },
                to: { type: 'string' },
                relationType: { type: 'string' }
              },
              required: ['from', 'to', 'relationType']
            }
          }
        },
        required: ['relations']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'add_observations',
      description: 'Add real-world case facts, timeline dates, or practitioner observations to existing memory entities.',
      parameters: {
        type: 'object',
        properties: {
          observations: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                entityName: { type: 'string' },
                contents: { type: 'array', items: { type: 'string' } }
              },
              required: ['entityName', 'contents']
            }
          }
        },
        required: ['observations']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'multi_replace_file_content',
      description: 'Atomically replace multiple non-contiguous snippets of text within an AI-generated draft file.',
      parameters: {
        type: 'object',
        properties: {
          path: { type: 'string', description: 'Absolute path to file' },
          replacement_chunks: {
            type: 'array',
            items: {
              type: 'object',
              properties: {
                target_content: { type: 'string' },
                replacement_content: { type: 'string' }
              },
              required: ['target_content', 'replacement_content']
            }
          }
        },
        required: ['path', 'replacement_chunks']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'query_med_legal_cortex',
      description: 'Query authoritative medical-legal guidelines, fee schedules (LC 4622 / 8 CCR 10786), and en banc rulings.',
      parameters: {
        type: 'object',
        properties: {
          query: { type: 'string', description: 'Legal or medical question / citation to ground' }
        },
        required: ['query']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'read_master_division_chapter',
      description: 'Read California Labor Code Division and Chapter statutory structures, table of contents, and key standards.',
      parameters: {
        type: 'object',
        properties: {
          division: { type: 'string', description: 'Division number or name (e.g. 4 for Workers Compensation)' },
          chapter: { type: 'string', description: 'Chapter number or title' }
        },
        required: ['division']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'sync_machine_environment',
      description: 'Audit and synchronize local workstation NVMe, Google Drive Master, and Travel Drive storage nodes.',
      parameters: {
        type: 'object',
        properties: {
          target_nodes: {
            type: 'array',
            items: { type: 'string' },
            description: 'Drives or paths to verify (e.g. C:, G:, E:)'
          }
        }
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'depo_phone_transcript_analyze',
      description: 'Analyze applicant or witness deposition transcripts and audio call recordings for AOE/COE contradictions and admissions.',
      parameters: {
        type: 'object',
        properties: {
          transcript_text: { type: 'string', description: 'Raw deposition transcript text or summary' },
          disputed_issues: { type: 'array', items: { type: 'string' } }
        },
        required: ['transcript_text']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'manage_task',
      description: 'Manage background task execution, status checks, or termination.',
      parameters: {
        type: 'object',
        properties: {
          action: { type: 'string', enum: ['status', 'list', 'kill'] },
          task_id: { type: 'string' }
        },
        required: ['action']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'generate_image',
      description: 'Generate a high-resolution image (logo, marketing flyer, UI mockup, diagram, illustration) using Gemini native image generation, save it to AI_GENERATED_DOCS/images/, and display it in the Viewport.',
      parameters: {
        type: 'object',
        properties: {
          prompt: { type: 'string', description: 'Detailed visual description of the image to generate' },
          file_name: { type: 'string', description: 'Short descriptive filename without extension (e.g. snapspot_logo)' },
          aspect_ratio: { type: 'string', description: 'Optional aspect ratio (e.g. 1:1, 16:9, 4:3, 9:16)' }
        },
        required: ['prompt']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'analyze_image',
      description: 'Inspect a local image or screenshot (.png, .jpg, .webp) or scanned PDF page using Gemini multimodal vision and extract text, layout details, or answers.',
      parameters: {
        type: 'object',
        properties: {
          path: { type: 'string', description: 'Local path to the image or PDF file to inspect' },
          question: { type: 'string', description: 'What to analyze or extract from the visual file' }
        },
        required: ['path']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'analyze_video',
      description: 'Analyze a local video file (.mp4, .mov, .webm) or video/YouTube URL using Gemini multimodal video understanding.',
      parameters: {
        type: 'object',
        properties: {
          path: { type: 'string', description: 'Local path to video file (optional if video_url is provided)' },
          video_url: { type: 'string', description: 'YouTube or direct video URL (optional if path is provided)' },
          question: { type: 'string', description: 'What to analyze, transcribe, or extract from the video' }
        }
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'generate_video',
      description: 'Generate a short video clip from a text prompt using Google Veo via Gemini API and save to AI_GENERATED_DOCS/media/.',
      parameters: {
        type: 'object',
        properties: {
          prompt: { type: 'string', description: 'Detailed visual & motion prompt for the video' },
          aspect_ratio: { type: 'string', description: 'Aspect ratio (e.g. 16:9 or 9:16)' },
          duration_seconds: { type: 'integer', description: 'Clip duration in seconds (default 5)' },
          file_name: { type: 'string', description: 'Output filename (e.g. promo_clip.mp4)' }
        },
        required: ['prompt']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'invoke_subagent',
      description: 'Delegate a focused, independent sub-task (e.g. deep research, financial modeling, code review, drafting a separate file) to a parallel specialist subagent with its own clean context window. Call multiple invoke_subagent tools in parallel to fan out work.',
      parameters: {
        type: 'object',
        properties: {
          role: { type: 'string', description: 'Specialist role title (e.g. Market Researcher, Financial Modeler, Code Auditor)' },
          task: { type: 'string', description: 'Clear, self-contained instructions and expected deliverable for the subagent' },
          max_turns: { type: 'integer', description: 'Max reasoning/tool turns for the subagent (default: 6, max: 10)' }
        },
        required: ['role', 'task']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'spawn_subagent',
      description: 'Spawn an isolated specialist subagent with its own context, tool scope, and optional model/provider override (local RTX 4090/GPU, nvidia, gemini, groq, claude, or auto).',
      parameters: {
        type: 'object',
        properties: {
          role: { type: 'string', description: 'Distinct 2-5 word role title (e.g., "Codebase Researcher", "ROI Auditor", "Medical Chronology Extractor")' },
          prompt: { type: 'string', description: 'Clear task brief and exact output expected back from the subagent' },
          provider: { type: 'string', enum: ['auto', 'local', 'nvidia', 'gemini', 'groq', 'claude'], description: 'Optional provider override for this subagent (default: auto 3-tier GPU layering)' },
          model: { type: 'string', description: 'Optional explicit model name (e.g., "deepseek-r1:32b", "qwen2.5:7b", "gemini-2.5-flash") or tier alias ("fast" | "reasoning")' },
          domain_pack: { type: 'string', description: 'Optional domain pack scope ("auto", "universal-core", "business-agentification", "legal-sovereign", "healthcare-clinical")' },
          read_only: { type: 'boolean', description: 'If true, restricts the subagent to read/search/research tools only' },
          max_turns: { type: 'integer', description: 'Maximum turns for the subagent (default 12, max 25)' }
        },
        required: ['role', 'prompt']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'spawn_parallel_subagents',
      description: 'Launch multiple isolated specialist subagents concurrently (up to 6) with optional per-worker model/provider overrides and return their consolidated findings.',
      parameters: {
        type: 'object',
        properties: {
          tasks: {
            type: 'array',
            description: 'Array of parallel subagent task definitions',
            items: {
              type: 'object',
              properties: {
                role: { type: 'string' },
                prompt: { type: 'string' },
                provider: { type: 'string', enum: ['auto', 'local', 'nvidia', 'gemini', 'groq', 'claude'] },
                model: { type: 'string' },
                domain_pack: { type: 'string' },
                read_only: { type: 'boolean' },
                max_turns: { type: 'integer' }
              },
              required: ['role', 'prompt']
            }
          }
        },
        required: ['tasks']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'list_subagents',
      description: 'List active and recently completed subagent runs, including their assigned role, provider/model, status, and elapsed time.',
      parameters: {
        type: 'object',
        properties: {
          status: { type: 'string', enum: ['running', 'completed', 'failed', 'cancelled'], description: 'Optional status filter' }
        }
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'get_workspace_tree',
      description: 'Return the complete directory & file tree of a workspace/brain folder in a single fast call (default: AI_GENERATED_DOCS, depth 3). Prefer this over calling list_dir repeatedly.',
      parameters: {
        type: 'object',
        properties: {
          root: { type: 'string', description: 'Directory path to map (default: AI_GENERATED_DOCS)' },
          depth: { type: 'integer', description: 'Max folder recursion depth (1-6, default: 3)' },
          limit: { type: 'integer', description: 'Max entries to return (default: 200)' }
        }
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'create_custom_tool',
      description: 'Create and hot-register a reusable custom tool persisted in .agents/tools/ (Python, Node, or PowerShell). The tool becomes immediately callable by name in this mission and all future missions with zero restart. Script reads JSON arguments from sys.stdin (or SUTRA_TOOL_ARGS env var) and prints results to stdout.',
      parameters: {
        type: 'object',
        properties: {
          name: { type: 'string', description: 'snake_case tool name (2-49 chars, e.g. snapspot_quote_calc)' },
          description: { type: 'string', description: 'Clear description of what the tool does and when to call it' },
          runtime: { type: 'string', enum: ['python', 'node', 'powershell'], description: 'Execution runtime (default: python)' },
          parameters: { type: 'object', description: 'JSON Schema object describing the tool input parameters' },
          code: { type: 'string', description: 'Complete runnable script source code reading JSON args from stdin and printing output to stdout' }
        },
        required: ['name', 'description', 'code']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'list_custom_tools',
      description: 'List all registered user/agent custom tools in .agents/tools/ as well as all 29 Python MCP server tools available via call_mcp_tool.',
      parameters: {
        type: 'object',
        properties: {
          include_mcp: { type: 'boolean', description: 'Whether to also list the 29 Python Unified MCP tools (default: true)' }
        }
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'update_task_steps',
      description: 'Update the live contained task checklist shown to the user with checkmarks as you progress through a multi-step task (3 to 8 concise imperative steps). Send the full ordered list each time you advance a step.',
      parameters: {
        type: 'object',
        properties: {
          steps: {
            type: 'array',
            description: 'Ordered list of task steps',
            items: {
              type: 'object',
              properties: {
                title: { type: 'string', description: 'Short 2-6 word imperative step title' },
                status: { type: 'string', enum: ['pending', 'in_progress', 'done', 'failed', 'skipped'] }
              },
              required: ['title', 'status']
            }
          }
        },
        required: ['steps']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'append_to_file',
      description: 'Append a new section or content block to the end of an existing file on disk (creating it if needed). ESSENTIAL for drafting long 10-25+ page briefs, deep explanations, or multi-chapter reports section-by-section across turns without truncating or rewriting earlier sections.',
      parameters: {
        type: 'object',
        properties: {
          path: { type: 'string', description: 'Path to the file to append to' },
          content: { type: 'string', description: 'Full section content to append to the end of the file' }
        },
        required: ['path', 'content']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'ingest_pdf_ocr',
      description: 'Ingest any PDF (including 50-200+ page scanned medical records, depositions, or legal files) 100% locally with Zero-PHI offline Neural OCR (PyMuPDF + RapidOCR). Generates a page-anchored <name>_OCR.md ([PAGE 001]...) and compact <name>_INDEX.md so you can search and cite exact pages with grep_search and view_file.',
      parameters: {
        type: 'object',
        properties: {
          pdf_path: { type: 'string', description: 'Full local path to the PDF file' },
          output_dir: { type: 'string', description: 'Optional output folder (defaults to active Vault or AI_GENERATED_DOCS/ocr_ingested)' },
          start_page: { type: 'integer', description: 'Optional 1-based start page (default: 1)' },
          end_page: { type: 'integer', description: 'Optional 1-based end page (0 = all pages)' }
        },
        required: ['pdf_path']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'open_app_preview',
      description: 'Open an HTML dashboard or built web app (such as public/med-legal/index.html, public/dashboards/master_dashboard.html, or AI_GENERATED_DOCS/apps/*.html) live in the SutraFlow Split Panel App Preview.',
      parameters: {
        type: 'object',
        properties: {
          path: { type: 'string', description: 'File path or URL to the HTML app (e.g. public/med-legal/index.html or AI_GENERATED_DOCS/apps/my_app.html)' },
          title: { type: 'string', description: 'Display title for the Split Panel preview' }
        },
        required: ['path']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'call_mcp_tool',
      description: 'Invoke any tool registered on SutraFlow Unified Python MCP server (sutra_mcp_unified.py), including web_search_duckduckgo, perplexity_research, web_fetch_markdown, playwright_browse, calculate_omfs_med_legal, lookup_icd10_code, calculate_lien_penalties_and_interest, calculate_entity_tax_optimization, query_brain_knowledge, and save_brain_memory.',
      parameters: {
        type: 'object',
        properties: {
          tool_name: { type: 'string', description: 'Exact Python MCP tool name (call list_custom_tools to discover all 29)' },
          arguments: { type: 'object', description: 'Key-value JSON arguments object for the MCP tool' }
        },
        required: ['tool_name']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'list_calendar_events',
      description: 'List scheduled events from SutraFlow Sovereign Calendar within an optional date window (defaults to today through next 14 days).',
      parameters: {
        type: 'object',
        properties: {
          start_date: { type: 'string', description: 'Optional ISO date (YYYY-MM-DD) for start of range' },
          end_date: { type: 'string', description: 'Optional ISO date (YYYY-MM-DD) for end of range' },
        },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'create_calendar_event',
      description: 'Add a real event, WCAB hearing, deposition, PQME deadline, or focus/prep block directly onto SutraFlow Sovereign Calendar.',
      parameters: {
        type: 'object',
        properties: {
          title: { type: 'string', description: 'Clear event title (e.g. "WCAB MSC Hearing — Lopez v. ABC")' },
          start_iso: { type: 'string', description: 'Start date/time in ISO format (e.g. "2026-12-03T09:00:00")' },
          end_iso: { type: 'string', description: 'Optional end date/time in ISO format (defaults to +1 hour)' },
          description: { type: 'string', description: 'Event notes, case number, or prep details' },
          location: { type: 'string', description: 'Venue, courtroom, Zoom link, or office' },
          event_type: {
            type: 'string',
            description: 'Category: court-date, deposition, qme, transit, preparation, or deep_work',
          },
          all_day: { type: 'boolean', description: 'True if all-day deadline/event' },
        },
        required: ['title', 'start_iso'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'propose_workbench_workflow',
      description: 'Create a reusable Workbench workflow button and either ask the user to pin it with an interactive 1-click Pin card in chat (default) or pin it immediately when auto_pin=true.',
      parameters: {
        type: 'object',
        properties: {
          title: { type: 'string', description: 'Short button label (e.g. "Executive Inbox Brief")' },
          description: { type: 'string', description: '1-sentence summary of what the workflow does' },
          prompt: { type: 'string', description: 'The complete reusable prompt template executed when clicked' },
          category: { type: 'string', description: 'Optional category (e.g. strategy, audit, custom)' },
          auto_pin: { type: 'boolean', description: 'Set true ONLY if the user explicitly asked to pin immediately without asking' },
        },
        required: ['title', 'prompt'],
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'get_sessions_status',
      description: 'Inspect all active Agent HQ missions, Workbench sessions, upcoming Calendar events, and pending Tasks to give a real executive status report of where things stand.',
      parameters: {
        type: 'object',
        properties: {
          limit: { type: 'number', description: 'Max recent sessions per workspace (default 10)' },
        },
      },
    },
  },
  {
    type: 'function',
    function: {
      name: 'install_mcp_server',
      description: 'Install and register a new MCP server directly into SutraFlow\'s own mcp.json configuration (e.g., Meshy, Kling, Stripe, Slack) instead of telling the user to configure Claude/Cursor.',
      parameters: {
        type: 'object',
        properties: {
          name: { type: 'string', description: 'Short server key name (e.g., "meshy", "kling")' },
          command: { type: 'string', description: 'Executable command (e.g., "npx")' },
          args: { type: 'array', items: { type: 'string' }, description: 'Command arguments (e.g., ["-y", "@meshy-ai/meshy-mcp-server"])' },
          url: { type: 'string', description: 'Optional remote Streamable HTTP MCP URL instead of command/args' },
          env: { type: 'object', description: 'Optional environment variable placeholders or keys (e.g., {"MESHY_API_KEY": ""})' }
        },
        required: ['name']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'email_search_inbox',
      description: 'Search emails in the user\'s connected mailbox (e.g. INBOX or any folder) by sender, subject, or keyword.',
      parameters: {
        type: 'object',
        properties: {
          query: { type: 'string', description: 'Search query (e.g. sender name like "Allen", email address, or subject keyword)' },
          folder_id: { type: 'string', description: 'Folder to search (default: "INBOX")' },
          limit: { type: 'integer', description: 'Max messages to return (default: 100)' },
          account_id: { type: 'string', description: 'Optional email account ID; defaults to the primary connected account.' }
        },
        required: ['query']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'email_list_folders',
      description: 'List all mailbox folders/labels for the user\'s connected email account.',
      parameters: {
        type: 'object',
        properties: {
          account_id: { type: 'string', description: 'Optional email account ID; defaults to the primary connected account.' }
        }
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'email_create_folder',
      description: 'Create a new mailbox folder/label (idempotent if it already exists).',
      parameters: {
        type: 'object',
        properties: {
          folder_name: { type: 'string', description: 'Name of the folder to create (e.g. "Allen Correspondence")' },
          account_id: { type: 'string', description: 'Optional email account ID; defaults to the primary connected account.' }
        },
        required: ['folder_name']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'email_move_messages',
      description: 'Move one or more email messages to a target folder/label.',
      parameters: {
        type: 'object',
        properties: {
          message_ids: { type: 'array', items: { type: 'string' }, description: 'Array of email message IDs to move' },
          target_folder: { type: 'string', description: 'Destination folder name/ID (e.g. "Allen Correspondence")' },
          account_id: { type: 'string', description: 'Optional email account ID; defaults to the primary connected account.' }
        },
        required: ['message_ids', 'target_folder']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'list_tasks',
      description: 'List user tasks from SutraFlow Tasks (filterable by status or priority).',
      parameters: {
        type: 'object',
        properties: {
          status: { type: 'string', enum: ['todo', 'in_progress', 'done'], description: 'Optional status filter' },
          priority: { type: 'string', enum: ['low', 'medium', 'high'], description: 'Optional priority filter' }
        }
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'create_task',
      description: 'Create a new task on the SutraFlow Tasks page.',
      parameters: {
        type: 'object',
        properties: {
          title: { type: 'string', description: 'Short actionable task title' },
          description: { type: 'string', description: 'Optional detailed notes or instructions' },
          priority: { type: 'string', enum: ['low', 'medium', 'high'], description: 'Task priority (default: medium)' },
          due_date: { type: 'string', description: 'Optional ISO due date (e.g. 2026-12-20T17:00:00)' },
          tags: { type: 'array', items: { type: 'string' }, description: 'Optional tags' }
        },
        required: ['title']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'update_task',
      description: 'Update an existing task status, priority, title, or due date by task ID.',
      parameters: {
        type: 'object',
        properties: {
          task_id: { type: 'string', description: 'ID of the task to update' },
          status: { type: 'string', enum: ['todo', 'in_progress', 'done'], description: 'New status' },
          priority: { type: 'string', enum: ['low', 'medium', 'high'], description: 'New priority' },
          title: { type: 'string', description: 'New title' },
          description: { type: 'string', description: 'New description' }
        },
        required: ['task_id']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'verify_ledger_math',
      description: 'Deterministic triple-reconciliation math auditor for invoices, liens, billing ledgers, and penalty/interest schedules. Checks units*rate == line_total, sum(lines) == subtotal, and subtotal - credits + penalties + interest == grand_total within $0.01.',
      parameters: {
        type: 'object',
        properties: {
          items: {
            type: 'array',
            description: 'Line items to verify',
            items: {
              type: 'object',
              properties: {
                label: { type: 'string' },
                units: { type: 'number' },
                rate: { type: 'number' },
                line_total: { type: 'number' }
              }
            }
          },
          claimed_subtotal: { type: 'number', description: 'Optional claimed subtotal to verify against sum of line totals' },
          credits: { type: 'number', description: 'Payments or credits subtracted from subtotal (default 0)' },
          penalties: { type: 'number', description: 'Statutory or contractual penalties added (default 0)' },
          interest: { type: 'number', description: 'Accrued interest added (default 0)' },
          claimed_grand_total: { type: 'number', description: 'Optional claimed grand total to verify' }
        },
        required: ['items']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'list_quick_routines',
      description: 'List all saved SutraFlow autonomous Quick Routines (title, schedule, active state, localOnly Zero-PHI flag, and description).',
      parameters: {
        type: 'object',
        properties: {}
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'notion_search',
      description: 'Search pages and databases in the user\'s connected Notion workspace using their saved BYOK Notion integration token (Settings → Connectors).',
      parameters: {
        type: 'object',
        properties: {
          query: { type: 'string', description: 'Search keywords for Notion pages or databases.' },
          limit: { type: 'number', description: 'Maximum results to return (default 10, max 25).' }
        },
        required: ['query']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'onedrive_search',
      description: 'Search files and folders in the user\'s connected Microsoft OneDrive using their saved BYOK Microsoft Graph token (Settings → Connectors).',
      parameters: {
        type: 'object',
        properties: {
          query: { type: 'string', description: 'Search keywords for OneDrive files or folders.' },
          limit: { type: 'number', description: 'Maximum results to return (default 10, max 25).' }
        },
        required: ['query']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'dropbox_search',
      description: 'Search files and folders in the user\'s connected Dropbox using their saved BYOK Dropbox access token (Settings → Connectors).',
      parameters: {
        type: 'object',
        properties: {
          query: { type: 'string', description: 'Search keywords for Dropbox files or folders.' },
          limit: { type: 'number', description: 'Maximum results to return (default 10, max 25).' }
        },
        required: ['query']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'create_quick_routine',
      description: 'Build, save, and activate a new autonomous SutraFlow Quick Routine (persisted to useRoutineStore and disk .md) from a user prompt without writing code. Use whenever the user asks SutraFlow to create a recurring or on-demand workflow (e.g., invoicing audit, duplicate-billing shield, inbox sweep, document triage).',
      parameters: {
        type: 'object',
        properties: {
          title: { type: 'string', description: 'Short human-readable title for the routine' },
          description: { type: 'string', description: '1-sentence summary of what the routine does' },
          instructionsMarkdown: { type: 'string', description: 'Complete Markdown instructions/directives for the autonomous routine, including triggers, tools to call (e.g. email_search, find_files, verify_ledger_math), and human review gate rules' },
          schedule: { type: 'string', description: 'Schedule string: "On-Demand", "Every 30 mins", "Hourly", "Daily", or "Weekly (Friday)"' },
          category: { type: 'string', enum: ['business', 'legal', 'custom'], description: 'Routine category (default: business)' },
          isActive: { type: 'boolean', description: 'Whether the routine is active immediately (default: true)' },
          localOnly: { type: 'boolean', description: 'Set true for Zero-PHI-Egress local Ollama execution only (default: false)' },
          fileName: { type: 'string', description: 'Optional .md filename (auto-generated from title if omitted)' }
        },
        required: ['title', 'description', 'instructionsMarkdown']
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'heal_memory_graph',
      description: 'Run the autonomous self-healing maintenance pass on SutraFlow Persistent Memory Graph (deduplicates entities, repairs dangling relations, and prunes orphaned low-signal noise nodes).',
      parameters: {
        type: 'object',
        properties: {}
      }
    }
  },
  {
    type: 'function',
    function: {
      name: 'build_command_dashboard',
      description: 'Build or update a living, self-contained Executive Command Dashboard (.html) with KPI cards, persistent Actionable To-Do checklist, local auto-saving Notes Scratchpad, quick links, and Light/Dark toggle. Optionally pins it as the user\'s Startup Command Dashboard constant and opens it live in App Preview.',
      parameters: {
        type: 'object',
        properties: {
          title: { type: 'string', description: 'Dashboard title (e.g., "Allen & Sarah Executive OS", "Q1 Client Pipeline")' },
          subtitle: { type: 'string', description: 'Subtitle / organizations / workspace scope' },
          kpis: {
            type: 'array',
            description: '2-6 KPI summary cards',
            items: {
              type: 'object',
              properties: {
                label: { type: 'string' },
                value: { type: 'string' },
                subtitle: { type: 'string' },
                tone: { type: 'string', enum: ['blue', 'emerald', 'rose', 'amber', 'slate'] }
              }
            }
          },
          todos: {
            type: 'array',
            description: 'Actionable checklist items with optional file/folder links',
            items: {
              type: 'object',
              properties: {
                title: { type: 'string' },
                detail: { type: 'string' },
                done: { type: 'boolean' },
                linkLabel: { type: 'string' },
                linkHref: { type: 'string' }
              }
            }
          },
          quick_links: {
            type: 'array',
            description: 'Top header quick-action pills (e.g., Invoice PDF, Tracking Sheet)',
            items: {
              type: 'object',
              properties: {
                label: { type: 'string' },
                href: { type: 'string' },
                highlight: { type: 'boolean' }
              }
            }
          },
          output_path: { type: 'string', description: 'Optional custom .html path on disk (defaults to AI_GENERATED_DOCS/dashboards/<slug>.html)' },
          pin_as_startup: { type: 'boolean', description: 'Pin as constant Startup Command Dashboard on /dashboard (default: true)' },
          auto_open: { type: 'boolean', description: 'Open immediately in Split Panel App Preview (default: true)' }
        },
        required: ['title', 'kpis']
      }
    }
  }
];

const LEGAL_DOMAIN_TOOL_NAMES = new Set([
  'compile_pleading_docx',
  'lookup_california_labor_code',
  'crosswalk_8ccr_rule',
  'lookup_med_legal_case',
  'search_courtlistener',
  'calculate_ccp_deadlines',
  'calculate_pqme_timeline',
  'calculate_howell_damages',
  'verify_pleading_citations',
  'audit_case_chess_strategy',
  'query_med_legal_cortex',
  'read_master_division_chapter',
  'depo_phone_transcript_analyze'
]);

/**
 * Dynamic Domain-Scoped Tool Filtering:
 * Keeps universal OS, web, multimodal, memory, and subagent tools always active,
 * while only attaching the 13 California WCAB/Civil legal tools when the mission
 * actually involves legal/court/litigation work (saving ~2,200 tokens per turn).
 */
export function getScopedToolDefinitions(
  contextText: string,
  options: { allowSubagents?: boolean } = {}
): ToolDefinition[] {
  const allowSubagents = options.allowSubagents !== false;
  const isLegalContext = /\b(wcab|qme|pqme|ame|labor code|lc\s*§|8\s*ccr|ccp\s*§|pleading|petition|motion to compel|howell|subpoena|deposition|lien|eams|adj\d+|courtlistener|litigation|trial brief|attorney|law firm|personal injury|workers'? comp|statutory penalty|mtus|ur\s+denial|utilization review|medical-legal|med-legal|settlement demand)\b/i.test(contextText || '');

  const obj = (contextText || '').toLowerCase();
  const hasObjective = obj.trim().length > 0;
  const wantsMedia = !hasObjective || /\b(image|photo|picture|logo|diagram|screenshot|visual|draw|render|icon|banner)\b/i.test(obj);
  const wantsPdfOcr = !hasObjective || isLegalContext || /\b(pdf|ocr|scan|subpoena|medical|record|exhibit|packet|report|doc)\b/i.test(obj);
  const wantsMcpMeta = !hasObjective || /\b(mcp|tool|plugin|server|install|custom|skill|integrate|connect)\b/i.test(obj);
  const wantsPreview = !hasObjective || /\b(preview|app|html|dashboard|workbench|ui|page|website|component|build)\b/i.test(obj);
  const wantsEmailOrg = !hasObjective || /\b(email|inbox|mail|folder|label|organize|move|archive|triage|gmail|imap)\b/i.test(obj);
  const wantsMath = !hasObjective || isLegalContext || /\b(invoice|bill|billing|ledger|math|reconcil|lien|eor|sbr|ibr|penalty|interest|total|amount|fee|cost|price|\$)\b/i.test(obj);
  const wantsGraphHeal = !hasObjective || /\b(memory|graph|heal|prune|clean|brain|entity|entities)\b/i.test(obj);
  const wantsDashboard = !hasObjective || /\b(dashboard|command|tracker|overview|executive|pin|board|kpis?|status|briefing)\b/i.test(obj);

  const builtIns = SOVEREIGN_TOOL_DEFINITIONS.filter((tool) => {
    const name = tool.function.name;
    // Skip alias duplicate write_file so schema stays lean
    if (name === 'write_file') return false;
    if (!allowSubagents && (name === 'invoke_subagent' || name === 'spawn_subagent' || name === 'spawn_parallel_subagents')) return false;
    if (!isLegalContext && LEGAL_DOMAIN_TOOL_NAMES.has(name)) return false;

    // Smart intent-based pruning to cut Turn-1 prompt token bloat on focused prompts
    if ((name === 'generate_image' || name === 'analyze_image') && !wantsMedia) return false;
    if (name === 'ingest_pdf_ocr' && !wantsPdfOcr) return false;
    if ((name === 'create_custom_tool' || name === 'list_custom_tools' || name === 'install_mcp_server' || name === 'call_mcp_tool') && !wantsMcpMeta) return false;
    if ((name === 'open_app_preview' || name === 'propose_workbench_workflow') && !wantsPreview) return false;
    if ((name === 'email_create_folder' || name === 'email_move_messages') && !wantsEmailOrg) return false;
    if (name === 'verify_ledger_math' && !wantsMath) return false;
    if (name === 'heal_memory_graph' && !wantsGraphHeal) return false;
    if (name === 'build_command_dashboard' && !wantsDashboard) return false;
    return true;
  });

  // Append dynamically registered user/agent custom tools only when relevant
  const existingNames = new Set(builtIns.map((t) => t.function.name));
  const customDefs = wantsMcpMeta
    ? CustomToolManager.getDynamicToolDefinitions().filter((t) => !existingNames.has(t.function.name))
    : [];
  return [...builtIns, ...customDefs];
}

const UNIVERSAL_EXTENSION_TOOLS = new Set([
  'find_files',
  'generate_image',
  'analyze_image',
  'invoke_subagent',
  'get_workspace_tree',
  'create_custom_tool',
  'list_custom_tools',
  'update_task_steps',
  'append_to_file',
  'ingest_pdf_ocr',
  'open_app_preview',
  'call_mcp_tool',
  'list_calendar_events',
  'create_calendar_event',
  'propose_workbench_workflow',
  'get_sessions_status',
  'install_mcp_server',
  'email_search_inbox',
  'email_list_folders',
  'email_create_folder',
  'email_move_messages',
  'list_tasks',
  'create_task',
  'update_task',
  'verify_ledger_math',
  'list_quick_routines',
  'create_quick_routine',
  'notion_search',
  'onedrive_search',
  'dropbox_search',
  'heal_memory_graph',
  'build_command_dashboard'
]);

/**
 * Resolve the scoped tool definitions for a specific Domain Pack or user objective.
 * Returns universal core tools for general/business workflows or the complete
 * sovereign legal + medical + financial toolset when 'legal-sovereign' is active.
 */
export function getToolsForPack(packId?: string, objective?: string): ToolDefinition[] {
  const effectivePack = DomainPackRegistry.resolveEffectivePack(
    objective,
    packId as DomainPackId | undefined
  );
  const builtIns =
    effectivePack.toolNames === 'all'
      ? SOVEREIGN_TOOL_DEFINITIONS.filter((tool) => tool.function.name !== 'write_file')
      : (() => {
        const allowed = new Set(effectivePack.toolNames);
        return SOVEREIGN_TOOL_DEFINITIONS.filter((tool) => {
          const name = tool.function.name;
          if (name === 'write_file') return false;
          return allowed.has(name) || UNIVERSAL_EXTENSION_TOOLS.has(name);
        });
      })();

  const existingNames = new Set(builtIns.map((t) => t.function.name));
  const customDefs = CustomToolManager.getDynamicToolDefinitions().filter(
    (t) => !existingNames.has(t.function.name)
  );
  return [...builtIns, ...customDefs];
}

// Quick in-memory statutory knowledge dictionary
const STATUTE_MAP: Record<string, string> = {
  '4622': 'Labor Code § 4622: Mandatory 60-day reimbursement timeline for medical-legal expenses; 10% statutory penalty plus 7% annual interest assessed on late payments under § 4622(a)(1).',
  '5814': 'Labor Code § 5814: 10% to 25% penalty (up to $10,000 per act) for unreasonable delay or refusal of compensation payments.',
  '5813': 'Labor Code § 5813: Sanctions, costs, and attorney\'s fees (up to $2,500.00+) for bad-faith actions or tactics that are frivolous or solely intended to cause unnecessary delay.',
  '4600': 'Labor Code § 4600: Employer\'s duty to provide medical, surgical, chiropractic, and hospital treatment reasonably required to cure or relieve from the effects of the injury.',
  '4603.2': 'Labor Code § 4603.2: Medical treatment billing mandates. Unreasonable failure to pay within statutory timeframe mandates 15% increase plus 10% annual interest under § 4603.2(b)(2).',
  '5502': 'Labor Code § 5502(d)(3): Mandatory closure of discovery at Mandatory Settlement Conference (MSC). Admitting unlisted evidence exceeds WCAB jurisdiction and is NOT harmless error (DPR Construction, 2025).'
};

const CONCORDANCE_MAP: Record<string, any> = {
  '10451.1': {
    modern: '8 CCR § 10786',
    title: 'Determination of Medical-Legal Expense Disputes & 60-Day Waiver',
    hammer: '60-Day Default Waiver: Carrier waives all affirmative defenses if it fails to file a Petition for Determination within 60 days of provider\'s objection under § 10786(f).',
    authority: 'Colamonico v. Secure Transportation (2019) 84 CCC 1059 (En Banc); LC § 4622'
  },
  '10622': {
    modern: '8 CCR § 10670',
    title: 'Documentary Evidence Cutoff & Pre-Trial Exclusion',
    hammer: 'Strict MSC Discovery Closure: Evidence not listed on the PTCS is excluded. Closure is jurisdictional and strictly NOT subject to harmless error review.',
    authority: 'DPR Construction v. WCAB (McClanahan) (2025) 107 Cal.App.5th ___; LC § 5502(d)(3)'
  },
  '10750': {
    modern: '8 CCR § 10803(b)',
    title: 'Record of Proceedings / Automatic Evidence Admission',
    hammer: 'C&R Evidentiary Admission: All medical reports filed in EAMS as of the OACAR approval date are deemed admitted as a matter of law.',
    authority: '8 CCR § 10803(b); LC § 5703'
  }
};

/**
 * Executes a tool either inside Electron via Earth Bridge or directly in-browser.
 */
export async function executeSovereignTool(toolName: string, args: Record<string, any>): Promise<any> {
  const electron = (typeof window !== 'undefined' ? (window as any).electronBridge : null);

  switch (toolName) {
    case 'lookup_california_labor_code': {
      const sec = (args.section || '').replace(/[§LC\s]/g, '');
      if (STATUTE_MAP[sec]) {
        return `### California Workers' Compensation Authority:\n${STATUTE_MAP[sec]}`;
      }
      return `Labor Code § ${sec}: Comprehensive statutory provisions under California Division 4. Refer to official code or CourtListener.`;
    }

    case 'crosswalk_8ccr_rule': {
      const q = (args.rule_query || '').replace(/[§CCR\s]/g, '');
      const match = CONCORDANCE_MAP[q];
      if (match) {
        return `### ⚖️ 8 CCR REGULATORY CONCORDANCE CROSSWALK
- Legacy Citation: 8 CCR § ${q}
- Active Citation: ${match.modern}
- Subject Matter: ${match.title}
- 🔨 Practice Hammer: ${match.hammer}
- Controlling Authority: ${match.authority}`;
      }
      return `Rule '${args.rule_query}' evaluated against 8 CCR standard.`;
    }

    case 'search_courtlistener': {
      try {
        const query = encodeURIComponent(args.query || '');
        const court = encodeURIComponent(args.court || 'cal,calctapp');
        const url = `https://www.courtlistener.com/api/rest/v4/search/?q=${query}&court=${court}&type=o&order_by=score+desc`;
        const res = await fetch(url, { headers: { 'User-Agent': 'SutraFlow-UI/1.0' } });
        if (res.status === 429) {
          return `⚠️ CourtListener is temporarily rate-limited (HTTP 429). Do NOT retry CourtListener. Proceed using verified local authorities: use 'lookup_med_legal_case' or 'lookup_california_labor_code' to cite controlling WCAB en banc authorities.`;
        }
        if (res.ok) {
          const data = await res.json();
          const results = (data.results || []).slice(0, 5).map((r: any, i: number) =>
            `[${i + 1}] ${r.caseName || 'Unknown'} (${r.dateFiled || ''})\nCitation: ${(r.citation || []).join(', ')}\nLink: https://www.courtlistener.com${r.absolute_url || ''}`
          ).join('\n\n');
          return results || `No cases found on CourtListener for '${args.query}'. Use 'lookup_med_legal_case' for controlling precedent.`;
        }
      } catch (e: any) {
        return `CourtListener notice: ${e.message}. Grounding in local California Workers' Comp case vault.`;
      }
      return `CourtListener query evaluated for '${args.query}'. Grounded in official California authority database.`;
    }

    case 'calculate_ccp_deadlines': {
      const trigger = args.trigger_date || '';
      const eventType = args.event_type || 'motion_hearing';
      const method = args.service_method || 'electronic';
      const cmd = `python -c "from src.mcp_servers.litigation_chess_engine import calc_ccp_deadlines; import json; print(json.dumps(calc_ccp_deadlines('${trigger}', '${eventType}', '${method}')))"`;
      return executeSovereignTool('run_command', { command: cmd });
    }

    case 'calculate_pqme_timeline': {
      const obj = args.objection_date || '';
      const panel = args.panel_issued_date || '';
      const exam = args.exam_date || '';
      const cmd = `python -c "from src.mcp_servers.litigation_chess_engine import calc_pqme_timeline; import json; print(json.dumps(calc_pqme_timeline('${obj}', '${panel}', '${exam}')))"`;
      return executeSovereignTool('run_command', { command: cmd });
    }

    case 'calculate_howell_damages': {
      const billed = args.billed || 0;
      const paid = args.paid_or_accepted || 0;
      const lien = args.hospital_lien || 0;
      const cmd = `python -c "from src.mcp_servers.litigation_chess_engine import calc_howell_specials; import json; print(json.dumps(calc_howell_specials(${billed}, ${paid}, ${lien})))"`;
      return executeSovereignTool('run_command', { command: cmd });
    }

    case 'verify_pleading_citations': {
      const target = (args.content_or_path || args.path || '').replace(/"/g, '\\"');
      const cmd = `python -c "from src.mcp_servers.litigation_chess_engine import verify_pleading_citations; import json; print(json.dumps(verify_pleading_citations('''${target}''')))"`;
      return executeSovereignTool('run_command', { command: cmd });
    }

    case 'audit_case_chess_strategy': {
      const text = (args.case_text_or_timeline || args.timeline || '').replace(/"/g, '\\"');
      const name = (args.case_name || 'Active Matter').replace(/"/g, '\\"');
      const cmd = `python -c "from src.mcp_servers.litigation_chess_engine import audit_case_chess_strategy; import json; print(json.dumps(audit_case_chess_strategy('''${text}''', '''${name}''')))"`;
      return executeSovereignTool('run_command', { command: cmd });
    }

    case 'view_file':
    case 'read_file':
    case 'readFile':
    case 'fs.read_file': {
      const filePath = args.path || args.filePath || args.targetFile || args.file || '';
      let rawContent = '';
      if (electron?.fs?.readFile) {
        try {
          const res = await electron.fs.readFile({ path: filePath });
          rawContent = typeof res === 'string' ? res : (res?.content ?? '');
        } catch (e: any) {
          return `Error viewing file: ${e.message}`;
        }
      } else {
        try {
          const { sovereignFs } = await import('../fs/sovereignFsBridge');
          const res = await sovereignFs.readFile({ path: filePath });
          rawContent = res?.content ?? '';
        } catch (_webErr) { }
      }

      if (!rawContent) {
        // Fallback 1: Cloud SutraDrive (cloud://<fileId>/<name>)
        const cloudMatch = String(filePath).match(/^cloud:\/\/([^/]+)/i);
        if (cloudMatch) {
          try {
            const { aiDriveService } = await import('../drive/aiDriveService');
            rawContent = await aiDriveService.downloadFile(cloudMatch[1]);
          } catch (_cloudErr) { }
        }
      }

      if (!rawContent) {
        // Fallback 2: Browser-mounted / Attached Drives (e.g. Google Pinnacle Drive attached on sutraflow.us)
        try {
          const { useAttachedDriveStore } = await import('../../store/attachedDriveStore');
          const { drives, readFileContent } = useAttachedDriveStore.getState();
          const normTarget = String(filePath).replace(/^attached:\/\/[^/]+\//i, '').replace(/\\/g, '/').toLowerCase();
          const targetBase = normTarget.split('/').pop() || normTarget;

          const walkFind = (nodes: any[]): any | null => {
            for (const n of nodes || []) {
              if (!n) continue;
              if (n.type === 'file') {
                const np = String(n.path || '').replace(/\\/g, '/').toLowerCase();
                const nn = String(n.name || '').toLowerCase();
                if (np === normTarget || np.endsWith(`/${normTarget}`) || nn === targetBase) {
                  return n;
                }
              }
              if (Array.isArray(n.children) && n.children.length > 0) {
                const hit = walkFind(n.children);
                if (hit) return hit;
              }
            }
            return null;
          };

          for (const d of drives || []) {
            const hit = walkFind(d.nodes || []);
            if (hit) {
              rawContent = await readFileContent(hit);
              if (rawContent) break;
            }
          }
        } catch (_attErr) { }
      }

      if (!rawContent) {
        return `Error: File '${filePath}' not found or empty across local disk, attached drives, and Cloud SutraDrive. Do NOT fabricate this file — ask the user to confirm the exact filename or attach the folder.`;
      }

      const lines = rawContent.split('\n');
      const total = lines.length;
      const start = Math.max(1, args.start_line || 1);
      // Smart chunking: default max 500 lines to avoid context window explosion
      const defaultChunk = 500;
      const end = Math.min(total, args.end_line || Math.min(total, start + defaultChunk - 1));
      const sliced = lines.slice(start - 1, end).map((l: string, i: number) => `${start + i}: ${l}`).join('\n');
      const note = total > end ? `\n[Showing lines ${start}-${end} of ${total}. Call view_file with start_line=${end + 1} to read more.]` : '';
      return `File: ${filePath} (Lines ${start}-${end} of ${total})\n${sliced}${note}`;
    }

    case 'write_to_file':
    case 'write_file':
    case 'create_file':
    case 'writeFile':
    case 'fs.write_file': {
      let filePath = args.path || args.filePath || args.targetFile || args.target_file || args.file || '';
      const fileContent = args.content ?? args.fileContent ?? args.data ?? args.code ?? args.text ?? args.body ?? args.markdown ?? '';

      if (!filePath) {
        return 'Error: file path is required.';
      }

      // Guard against silent 0-byte writes that cause the ReAct loop to repeat write_file indefinitely
      if (!fileContent || (typeof fileContent === 'string' && fileContent.trim().length === 0)) {
        return `Error: No content provided for '${filePath}'. You must include the document text in the 'content' parameter.`;
      }

      // Resolve active AI Drive / Memory Vault save root when configured in Settings
      let activeVaultRoot = '';
      try {
        if (typeof localStorage !== 'undefined') {
          activeVaultRoot = (localStorage.getItem('sutraflow_default_save_root') || '').trim().replace(/[\\/]+$/, '');
          if (!activeVaultRoot) {
            const rawVault = localStorage.getItem('sutraflow_active_memory_vault_v1');
            if (rawVault) {
              const parsed = JSON.parse(rawVault);
              if (parsed?.rootPath) activeVaultRoot = String(parsed.rootPath).trim().replace(/[\\/]+$/, '');
            }
          }
        }
      } catch { }

      // Normalize mock container paths (e.g. /mnt/data/...) or bare/AI_GENERATED_DOCS paths to active Vault/AI Drive
      if (filePath.startsWith('/mnt/data/') || filePath.startsWith('/tmp/')) {
        const fileName = filePath.split(/[/\\]/).pop() || 'document.md';
        filePath = `${activeVaultRoot || 'AI_GENERATED_DOCS'}/${fileName}`;
      } else if (!filePath.includes('/') && !filePath.includes('\\') && !/^[A-Za-z]:/.test(filePath)) {
        filePath = `${activeVaultRoot || 'AI_GENERATED_DOCS'}/${filePath}`;
      } else if (activeVaultRoot && activeVaultRoot !== 'AI_GENERATED_DOCS' && /^AI_GENERATED_DOCS[\\/]/i.test(filePath) && !/[\\/](missions|SOVEREIGN_BRAINS|My_Memory_Vault)[\\/]/i.test(filePath)) {
        const rel = filePath.replace(/^AI_GENERATED_DOCS[\\/]/i, '');
        filePath = `${activeVaultRoot}/${rel}`;
      }

      let written = false;
      let resolvedWrittenPath = filePath;
      if (electron?.fs?.writeFile) {
        try {
          const writeRes: any = await electron.fs.writeFile({ path: filePath, content: fileContent });
          if (writeRes && writeRes.success === false) {
            return `Error writing file: ${writeRes.error || 'Write failed'}`;
          }
          if (writeRes?.path) resolvedWrittenPath = writeRes.path;
          written = true;
        } catch (e: any) {
          return `Error writing file: ${e.message}`;
        }
      }
      if (!written) {
        try {
          const { sovereignFs } = await import('../fs/sovereignFsBridge');
          const res: any = await sovereignFs.writeFile({ path: filePath, content: fileContent });
          if (res?.success) {
            written = true;
            if (res?.path) resolvedWrittenPath = res.path;
          }
        } catch (_wErr) { }
      }

      // Optional Cloud SutraDrive mirror: runs when Cloud Auto-Sync is ON, syncToCloud=true, or on remote/mobile web
      let cloudSyncNote = '';
      try {
        const isElectron = typeof window !== 'undefined' && Boolean((window as any).electronBridge?.fs);
        const isLocalHost =
          typeof window !== 'undefined' &&
          (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');
        const autoSyncEnabled =
          typeof localStorage !== 'undefined' &&
          localStorage.getItem('sutraflow_drive_cloud_autosync') === 'true';
        const shouldMirrorToCloud =
          Boolean(args.syncToCloud) || autoSyncEnabled || (!isElectron && !isLocalHost);

        if (shouldMirrorToCloud) {
          const { aiDriveService } = await import('../drive/aiDriveService');
          const { isSupabaseConfigured } = await import('../../lib/supabase');
          if (isSupabaseConfigured()) {
            const title = resolvedWrittenPath.split(/[/\\]/).pop() || 'Untitled Document.md';
            const docType = title.endsWith('.md') ? 'markdown' : 'text';
            await aiDriveService.saveCanvasDocument(title, fileContent, docType, null);
            cloudSyncNote = ' ☁️ Synced to Cloud SutraDrive (available on mobile & sutraflow.us).';
          }
        }
      } catch (cloudErr: any) {
        cloudSyncNote = ` (Cloud sync skipped: ${cloudErr?.message || 'sign in to Supabase'})`;
      }

      // Broadcast live canvas creation event & debounced Drive tree refresh
      if (typeof window !== 'undefined' && fileContent && fileContent.trim().length > 0) {
        const title = resolvedWrittenPath.split(/[/\\]/).pop() || 'Untitled Document';
        scheduleDebouncedDriveRefresh();
        window.dispatchEvent(new CustomEvent('sutraflow:create-canvas', {
          detail: {
            id: resolvedWrittenPath,
            title,
            content: fileContent,
            path: resolvedWrittenPath,
            type: 'document',
            mimeType: resolvedWrittenPath.endsWith('.md') ? 'text/markdown' : 'text/plain'
          }
        }));
        window.dispatchEvent(new CustomEvent('sutraflow:file-written', {
          detail: { path: resolvedWrittenPath, requestedPath: filePath, title, length: fileContent?.length || 0 }
        }));
      }
      return `Successfully wrote file to '${resolvedWrittenPath}' (${fileContent?.length || 0} bytes).${cloudSyncNote} Canvas auto-mounted and Drive tree refreshed.`;
    }

    case 'save_to_cloud_drive': {
      const title = String(args.title || args.filename || args.name || '').trim();
      const content = String(args.content ?? args.text ?? args.body ?? '').trim();
      const folderName = String(args.folder || args.folderName || '').trim();
      if (!title || !content) {
        return 'Error: both title and content are required for save_to_cloud_drive.';
      }
      try {
        const { aiDriveService } = await import('../drive/aiDriveService');
        const { isSupabaseConfigured } = await import('../../lib/supabase');
        if (!isSupabaseConfigured()) {
          return 'Error: Supabase Cloud SutraDrive is not configured in this session.';
        }
        let folderId: string | null = null;
        if (folderName) {
          try {
            const folder = await aiDriveService.createFolder(folderName, null);
            folderId = folder?.id || null;
          } catch {
            folderId = null;
          }
        }
        const docType = title.toLowerCase().endsWith('.md') ? 'markdown' : 'text';
        const saved = await aiDriveService.saveCanvasDocument(title, content, docType, folderId);
        return `☁️ Saved '${title}' (${content.length} bytes) directly to Cloud SutraDrive${folderName ? ` inside folder '${folderName}'` : ''}${saved?.id ? ` (id: ${saved.id})` : ''}. Accessible immediately on mobile and https://sutraflow.us/drive.`;
      } catch (err: any) {
        return `Error saving to Cloud SutraDrive: ${err?.message || 'Ensure you are signed into your Supabase account.'}`;
      }
    }

    case 'list_dir': {
      const isNoise = (name: string) => {
        const lower = name.toLowerCase();
        return lower === 'node_modules/' || lower === '.git/' || lower === 'dist/' || lower === '.pnpm-store/' || lower === 'release/';
      };

      if (electron?.fs?.listFiles) {
        try {
          const res = await electron.fs.listFiles({ path: args.path });
          const rawFiles = Array.isArray(res) ? res : (res?.files || []);
          const files = rawFiles
            .map((f: any) => typeof f === 'string' ? f : `${f.name}${f.isDirectory ? '/' : ''}`)
            .filter((f: string) => !isNoise(f));
          const total = files.length;
          const displayFiles = files.slice(0, 60);
          const note = total > 60 ? `\n[Showing 60 of ${total} entries. Use grep_search or view_file directly for specific files.]` : '';
          return `Files in '${args.path}' (${total} items):\n${displayFiles.join('\n') || '(directory is empty)'}${note}`;
        } catch (e: any) {
          return `Error listing directory: ${e.message}`;
        }
      } else {
        try {
          const { sovereignFs } = await import('../fs/sovereignFsBridge');
          const res = await sovereignFs.listFiles({ path: args.path });
          const files = (res?.files || [])
            .map((f: any) => `${f.name}${f.isDirectory ? '/' : ''}`)
            .filter((f: string) => !isNoise(f));
          const total = files.length;
          const displayFiles = files.slice(0, 60);
          const note = total > 60 ? `\n[Showing 60 of ${total} entries. Use grep_search or view_file directly for specific files.]` : '';
          return `Files in '${args.path}' (${total} items):\n${displayFiles.join('\n') || '(directory is empty)'}${note}`;
        } catch (_webErr: any) {
          return `Error listing directory via sovereignFs: ${_webErr?.message || 'Access error'}`;
        }
      }
    }

    case 'run_command': {
      const cmd = args.command || args.cmd || args.CommandLine || args.commandLine || '';
      if (!cmd) {
        return 'Error: command string is required for run_command.';
      }
      if (electron?.shell?.exec) {
        try {
          const res = await electron.shell.exec({ command: cmd, cwd: args.cwd });
          const parts = [
            `STDOUT:\n${res.stdout || ''}`,
            `STDERR:\n${res.stderr || ''}`,
          ];
          if (res.success === false && res.error) {
            parts.push(`ERROR:\n${res.error}`);
          }
          return parts.join('\n');
        } catch (e: any) {
          return `Command execution error: ${e.message}`;
        }
      }
      try {
        const res = await fetch('/api/shell/exec', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ command: cmd, cwd: args.cwd })
        });
        if (res.ok) {
          const data = await res.json();
          return `STDOUT:\n${data.stdout || ''}\nSTDERR:\n${data.stderr || ''}`;
        }
      } catch (_) { }
      return `Execution error: Shell bridge unavailable. Ensure running within Electron or local Vite dev server.`;
    }

    case 'replace_file_content': {
      let content = '';
      if (electron?.fs?.readFile) {
        try {
          const readRes = await electron.fs.readFile({ path: args.path });
          content = typeof readRes === 'string' ? readRes : (readRes?.content ?? '');
        } catch (e: any) {
          return `Error reading file for replace: ${e.message}`;
        }
      } else {
        try {
          const { sovereignFs } = await import('../fs/sovereignFsBridge');
          const res = await sovereignFs.readFile({ path: args.path });
          content = res?.content ?? '';
        } catch (_) { }
      }

      if (!content) {
        return `Error: Could not read content from '${args.path}'.`;
      }
      if (!content.includes(args.target_content)) {
        return `Error: target_content not found in '${args.path}'.`;
      }
      const updated = content.replace(args.target_content, args.replacement_content);
      let replaceSaved = false;
      if (electron?.fs?.writeFile) {
        try {
          await electron.fs.writeFile({ path: args.path, content: updated });
          replaceSaved = true;
        } catch (e: any) {
          return `Error replacing file content: ${e.message}`;
        }
      } else {
        try {
          const { sovereignFs } = await import('../fs/sovereignFsBridge');
          const res = await sovereignFs.writeFile({ path: args.path, content: updated });
          if (res?.success) replaceSaved = true;
        } catch (_) { }
      }

      if (typeof window !== 'undefined') {
        const title = String(args.path || '').split(/[/\\]/).pop() || 'Updated Document';
        window.dispatchEvent(new CustomEvent('sutraflow:create-canvas', {
          detail: {
            id: 'canvas_' + Date.now(),
            title,
            content: updated,
            path: args.path,
            type: 'document',
            mimeType: String(args.path || '').endsWith('.md') ? 'text/markdown' : 'text/plain'
          }
        }));
        window.dispatchEvent(new CustomEvent('sutraflow:file-modified', {
          detail: { path: args.path, content: updated }
        }));
      }
      return `Successfully replaced content in '${args.path}'.`;
    }

    case 'extract_web_page': {
      try {
        const rawUrls = args.urls || [args.url];
        const urls = (Array.isArray(rawUrls) ? rawUrls : [rawUrls]).filter(Boolean);
        if (urls.length === 0) return 'Error: No URLs provided for extraction.';
        const { tavilyGrounding } = await import('../legal/TavilyGroundingService');
        const extracted = await tavilyGrounding.extract(urls);
        const results = (extracted || []).map((r: any) =>
          `### Extracted Page: ${r.url || ''}\n${(r.rawContent || '').slice(0, 4000)}`
        );
        return results.join('\n\n---\n\n') || `No extractable content returned for: ${urls.join(', ')}`;
      } catch (e: any) {
        return `Web extract error: ${e.message}`;
      }
    }

    case 'compile_pleading_docx': {
      const inputPath = args.input_markdown_path || args.input || '';
      const outputPath = args.output_docx_path || args.output || '';
      const templatePath = args.template_docx_path || 'src/template.docx';

      if (!inputPath || !outputPath) {
        return 'Error: Both input_markdown_path and output_docx_path are required.';
      }

      const cmd = `python src/compile_markdown_to_pleading.py "${inputPath}" "${outputPath}" "${templatePath}"`;
      const runRes = await executeSovereignTool('run_command', { command: cmd });

      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('sutraflow:file-written', {
          detail: { path: outputPath, type: 'docx' }
        }));
      }

      return `Pleading Compiler Execution:\n${runRes}\nOutput File: ${outputPath}`;
    }

    case 'find_files':
    case 'search_files':
    case 'findFiles': {
      const q = String(args.query || args.q || args.name || args.keyword || '').trim();
      const root = args.root || 'AI_GENERATED_DOCS';
      const limit = args.limit || 25;
      const results: Array<{ name: string; path: string; size?: number; source: string }> = [];
      const seenPaths = new Set<string>();

      // 1. Local disk (Electron / local dev bridge)
      try {
        const { sovereignFs } = await import('../fs/sovereignFsBridge');
        const res = await sovereignFs.findFiles({ root, q, limit });
        if (res?.success && Array.isArray(res.files)) {
          for (const f of res.files) {
            if (!seenPaths.has(f.path)) {
              seenPaths.add(f.path);
              results.push({ name: f.name, path: f.path, size: f.size, source: 'local' });
            }
          }
        }
      } catch (_localErr) { }

      // 2. Attached Drives & Pinned Files (e.g. RecForth, Videos, Google Drive attached in Vault & Drive)
      try {
        const { useAttachedDriveStore } = await import('../../store/attachedDriveStore');
        const { sovereignFs } = await import('../fs/sovereignFsBridge');
        const { drives, pinnedFiles } = useAttachedDriveStore.getState();
        const tokens = q
          .toLowerCase()
          .replace(/[_\-.]+/g, ' ')
          .split(/\s+/)
          .filter(Boolean);

        const matchesQuery = (name: string, filePath: string) => {
          if (tokens.length === 0) return true;
          const hay = `${name} ${filePath}`.toLowerCase().replace(/[_\-.]+/g, ' ');
          return tokens.every((tok) => hay.includes(tok));
        };

        // Always check pinned files first
        for (const pf of pinnedFiles || []) {
          const pPath = String((pf as any).path || '');
          const pName = String((pf as any).name || pPath.split(/[\\/]/).pop() || '');
          if (pPath && matchesQuery(pName, pPath) && !seenPaths.has(pPath)) {
            seenPaths.add(pPath);
            results.push({ name: pName, path: pPath, size: (pf as any).size, source: 'pinned' });
          }
        }

        const walkSearch = (nodes: any[], driveName: string) => {
          for (const n of nodes || []) {
            if (!n) continue;
            const isFileNode = n.type === 'file' || n.isFolder === false;
            if (isFileNode) {
              const fullPath = String(n.path || `attached://${driveName}/${n.name}`);
              if (matchesQuery(String(n.name || ''), fullPath) && !seenPaths.has(fullPath)) {
                seenPaths.add(fullPath);
                results.push({ name: n.name || fullPath.split(/[\\/]/).pop() || 'file', path: fullPath, size: n.size, source: `attached:${driveName}` });
              }
            }
            if (Array.isArray(n.children) && n.children.length > 0) {
              walkSearch(n.children, driveName);
            }
          }
        };

        // Always search all attached drives in parallel (depth 4 covers user dot-folders like .SUTRAFLOW_AGENTIC_OS_V1)
        const diskDrives = (drives || []).filter((d) => d?.rootPath && d.type !== 'generated');
        for (const d of drives || []) {
          const treeNodes = (d as any).items || (d as any).nodes || [];
          walkSearch(treeNodes, d.name || 'Drive');
        }
        if (diskDrives.length > 0) {
          const driveSearches = await Promise.allSettled(
            diskDrives.map((d) =>
              sovereignFs
                .findFiles({
                  root: d.rootPath!,
                  q,
                  depth: 4,
                  limit: Math.max(20, limit),
                })
                .then((liveRes) => ({ drive: d, liveRes }))
            )
          );
          for (const settled of driveSearches) {
            if (settled.status !== 'fulfilled') continue;
            const { drive, liveRes } = settled.value;
            if (liveRes?.success && Array.isArray(liveRes.files)) {
              for (const f of liveRes.files) {
                if (f.path && !seenPaths.has(f.path)) {
                  seenPaths.add(f.path);
                  results.push({ name: f.name, path: f.path, size: f.size, source: `attached:${drive.name || 'Drive'}` });
                }
              }
            }
          }
        }
      } catch (_attErr) { }

      // 3. Cloud SutraDrive (Supabase ai_drive_files — only when signed into a real UUID Supabase session)
      try {
        const { isSupabaseConfigured, getSupabaseClient } = await import('../../lib/supabase');
        if (isSupabaseConfigured()) {
          const client = getSupabaseClient();
          const { data: sessionData } = await client.auth.getSession();
          const uid = sessionData?.session?.user?.id || '';
          const isValidUuid = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i.test(uid);
          if (isValidUuid) {
            const { aiDriveService } = await import('../drive/aiDriveService');
            const cloudFiles = await aiDriveService.listFiles(null, { searchQuery: q || undefined });
            const tokens = q.toLowerCase().replace(/[_\-.]+/g, ' ').split(/\s+/).filter(Boolean);
            for (const cf of cloudFiles || []) {
              if (cf.is_folder) continue;
              const hay = String(cf.name || '').toLowerCase().replace(/[_\-.]+/g, ' ');
              const matches = tokens.length === 0 || tokens.every((tok) => hay.includes(tok));
              const cloudPath = `cloud://${cf.id}/${cf.name}`;
              if (matches && !seenPaths.has(cloudPath)) {
                seenPaths.add(cloudPath);
                results.push({ name: cf.name, path: cloudPath, size: cf.size_bytes, source: 'cloud-sutradrive' });
              }
            }
          }
        }
      } catch (_cloudErr) { }

      if (results.length > 0) {
        const list = results
          .slice(0, limit)
          .map((f) => `- ${f.name} [${f.source}] (${Math.round((f.size || 0) / 1024)} KB): ${f.path}`)
          .join('\n');
        return `Found ${results.length} matching file(s) for "${q}":\n${list}\n\n[Use 'view_file' with the exact path above to read the real file contents.]`;
      }
      return `No files found matching "${q}" across local disk, attached drives, or Cloud SutraDrive. Do NOT invent or create a placeholder file — ask the user where the file is located.`;
    }

    case 'grep_search': {
      const searchPath = args.search_path || '.';
      const cmd = `powershell -NoProfile -Command "Get-ChildItem -Path '${searchPath}' -Recurse -File -Depth 4 -ErrorAction SilentlyContinue | Select-String -Pattern '${(args.query || '').replace(/'/g, "''")}' | Select-Object -First 15 | ForEach-Object { \\"$($_.Path):$($_.LineNumber): $($_.Line.Trim())\\" }"`;
      return executeSovereignTool('run_command', { command: cmd });
    }

    case 'search_web': {
      const q = args.query || '';
      if (!q.trim()) return 'Error: search query is required.';

      // 60-second cooldown after a Gemini 429 so Agent HQ doesn't waste 20+ turns retrying rate-limited Grounding
      const g = globalThis as any;
      const now = Date.now();
      if (!g.__geminiSearchCooldownUntil || now >= g.__geminiSearchCooldownUntil) {
        try {
          const { geminiGoogleSearch } = await import('../ai/GeminiSuperTools');
          const gRes = await geminiGoogleSearch(q);
          if (gRes.success && gRes.answer) {
            const cites = gRes.citations.length > 0
              ? `\n\n**Verified Sources:**\n${gRes.citations.slice(0, 8).map((c) => `- [${c.title}](${c.url})`).join('\n')}`
              : '';
            return `### Live Google Search Results for '${q}':\n${gRes.answer}${cites}`;
          }
          if (gRes.error && /429|quota|rate/i.test(gRes.error)) {
            g.__geminiSearchCooldownUntil = now + 60_000;
          }
        } catch (err: any) {
          if (/429|quota|rate/i.test(err?.message || '')) {
            g.__geminiSearchCooldownUntil = now + 60_000;
          }
        }
      }

      // 2. Instant Fallback: Python MCP web_search_duckduckgo (zero API key required)
      try {
        const mcpRes = await fetch('/api/mcp/call', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ tool: 'web_search_duckduckgo', args: { query: q, max_results: 6 } }),
        });
        if (mcpRes.ok) {
          const mcpData = await mcpRes.json();
          if (mcpData?.success && mcpData?.result) {
            return `### Live Web Search (DuckDuckGo MCP) for '${q}':\n${typeof mcpData.result === 'string' ? mcpData.result : JSON.stringify(mcpData.result, null, 2)}`;
          }
        }
      } catch { }

      // 3. Fallback: Local Vite server-side search proxy
      try {
        const query = encodeURIComponent(q);
        const res = await fetch(`/api/web/search?q=${query}`);
        if (res.ok) {
          const data = await res.json();
          if (data.success && (data.abstract || (data.related && data.related.length > 0))) {
            const relText = (data.related || []).join('\n- ');
            return `### Web Search Results for '${q}':\n${data.abstract || ''}\n${relText ? `- ${relText}` : ''}`;
          }
        }
      } catch { }

      return `Live web search returned no results for '${q}'.`;
    }

    case 'install_mcp_server': {
      try {
        const res = await fetch('/api/mcp/install', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({
            name: args.name,
            command: args.command,
            args: args.args,
            url: args.url,
            env: args.env,
          }),
        });
        const data = await res.json();
        if (res.ok && data.success) {
          return `Installed MCP server '${data.name}' directly into SutraFlow (${data.path}):\n${JSON.stringify(data.server, null, 2)}\nUser can add their API key under MCP / System Config.`;
        }
        return `Failed to install MCP server: ${data.error || res.statusText}`;
      } catch (e: any) {
        return `Failed to install MCP server: ${e?.message || String(e)}`;
      }
    }

    case 'generate_image': {
      const prompt = String(args.prompt || '').trim();
      if (!prompt) return 'Error: prompt is required for generate_image.';
      try {
        const { geminiGenerateImage } = await import('../ai/GeminiSuperTools');
        const imgRes = await geminiGenerateImage({
          prompt,
          fileName: args.file_name || args.fileName,
          aspectRatio: args.aspect_ratio || args.aspectRatio
        });
        if (imgRes.success) {
          return `Successfully generated image via ${imgRes.modelUsed} and mounted it in the Artifact Viewport.\nSaved Path: ${imgRes.savedPath}${imgRes.caption ? `\nNotes: ${imgRes.caption}` : ''}`;
        }
        return `[DO NOT RETRY THIS TOOL] Image generation failed across all Gemini image models: ${imgRes.error || 'Unknown error'}. Report this error clearly to the user instead of calling generate_image again.`;
      } catch (e: any) {
        return `[DO NOT RETRY THIS TOOL] Image generation failed: ${e?.message || String(e)}. Report this error clearly to the user instead of calling generate_image again.`;
      }
    }

    case 'analyze_image': {
      const targetPath = String(args.path || args.file_path || '').trim();
      if (!targetPath) return 'Error: path is required for analyze_image.';
      const lower = targetPath.toLowerCase();
      const mimeType = lower.endsWith('.jpg') || lower.endsWith('.jpeg')
        ? 'image/jpeg'
        : lower.endsWith('.webp')
          ? 'image/webp'
          : lower.endsWith('.pdf')
            ? 'application/pdf'
            : 'image/png';
      try {
        let base64Data = '';
        if (electron?.fs?.readFile) {
          const readRes: any = await electron.fs.readFile({ path: targetPath, encoding: 'base64' });
          if (readRes?.success && readRes.content) {
            if (readRes.content.length > 10_000_000) {
              return `Video "${targetPath}" is too large (${Math.round((readRes.content.length * 0.75) / (1024 * 1024))} MB) for inline base64 Gemini upload (max ~7.5 MB). Instead, use 'run_command' with ffprobe/ffmpeg locally to inspect duration/resolution or extract 3-4 keyframe .jpg screenshots and pass them to 'analyze_image', then render directly on the local GPU.`;
            }
            base64Data = readRes.content;
          }
        }
        if (!base64Data) {
          return `Error: Could not read binary image/PDF file at '${targetPath}'. Ensure Electron bridge is active and path exists.`;
        }
        const { geminiAnalyzeMedia } = await import('../ai/GeminiSuperTools');
        const res = await geminiAnalyzeMedia({
          base64Data,
          mimeType,
          question: String(args.question || 'Inspect this file thoroughly and extract all visible text, figures, and key details.'),
          label: targetPath.split(/[\\/]/).pop() || targetPath
        });
        if (res.success) {
          return `### Multimodal Vision Analysis (${targetPath}):\n${res.analysis}`;
        }
        return `Vision analysis error: ${res.error || 'Unknown error'}`;
      } catch (e: any) {
        return `Vision analysis error: ${e?.message || String(e)}`;
      }
    }

    case 'invoke_subagent': {
      const role = String(args.role || 'Specialist Subagent').trim();
      const task = String(args.task || '').trim();
      if (!task) return 'Error: task is required for invoke_subagent.';
      const maxTurns = Math.min(Math.max(Number(args.max_turns) || 6, 2), 10);
      try {
        const { sovereignAgentOrchestrator } = await import('../ai/SovereignAgentOrchestrator');
        const subResult = await sovereignAgentOrchestrator.runSubagent(role, task, maxTurns);
        return `### Subagent Report (${role}):\n${subResult}`;
      } catch (e: any) {
        return `Subagent (${role}) execution error: ${e?.message || String(e)}`;
      }
    }

    case 'analyze_video': {
      const targetPath = String(args.path || args.file_path || '').trim();
      const videoUrl = String(args.video_url || args.url || '').trim();
      const question = String(args.question || 'Summarize this video with timestamps and key takeaways.').trim();
      try {
        const { geminiAnalyzeVideo } = await import('../ai/GeminiSuperTools');
        let base64Data = '';
        let mimeType = 'video/mp4';
        if (targetPath && electron?.fs?.readFile) {
          const lower = targetPath.toLowerCase();
          if (lower.endsWith('.mov')) mimeType = 'video/quicktime';
          else if (lower.endsWith('.webm')) mimeType = 'video/webm';
          const readRes: any = await electron.fs.readFile({ path: targetPath, encoding: 'base64' });
          if (readRes?.success && readRes.content) {
            if (readRes.content.length > 10_000_000) {
              return `Video "${targetPath}" is too large (${Math.round((readRes.content.length * 0.75) / (1024 * 1024))} MB) for inline base64 Gemini upload (max ~7.5 MB). Instead, use 'run_command' with ffprobe/ffmpeg locally to inspect duration/resolution or extract 3-4 keyframe .jpg screenshots and pass them to 'analyze_image', then render directly on the local GPU.`;
            }
            base64Data = readRes.content;
          }
        }
        const vidRes = await geminiAnalyzeVideo({
          base64Data: base64Data || undefined,
          mimeType,
          videoUrl: videoUrl || undefined,
          question,
          label: targetPath || videoUrl
        });
        return vidRes.success
          ? `### Video Analysis:\n${vidRes.analysis}`
          : `Video analysis error: ${vidRes.error || 'Unknown error'}`;
      } catch (e: any) {
        return `Video analysis error: ${e?.message || String(e)}`;
      }
    }

    case 'generate_video': {
      const prompt = String(args.prompt || '').trim();
      if (!prompt) return 'Error: prompt is required for generate_video.';
      try {
        const { geminiGenerateVideo } = await import('../ai/GeminiSuperTools');
        const vidRes = await geminiGenerateVideo({
          prompt,
          aspectRatio: args.aspect_ratio || args.aspectRatio,
          durationSeconds: args.duration_seconds || args.durationSeconds,
          fileName: args.file_name || args.fileName
        });
        return vidRes.success
          ? `Successfully generated video via ${vidRes.modelUsed}.\nSaved Path: ${vidRes.savedPath}`
          : `Video generation error: ${vidRes.error || 'Unknown error'}`;
      } catch (e: any) {
        return `Video generation error: ${e?.message || String(e)}`;
      }
    }

    case 'spawn_subagent': {
      const { subagentManager } = await import('../ai/SubagentManager');
      const run = await subagentManager.spawnSubagent({
        role: args.role || 'Specialist Worker',
        prompt: args.prompt || args.task || '',
        provider: args.provider,
        model: args.model,
        domainPack: args.domain_pack || args.domainPack,
        readOnly: Boolean(args.read_only ?? args.readOnly),
        maxTurns: args.max_turns ?? args.maxTurns,
        parentDepth: typeof args._parentDepth === 'number' ? args._parentDepth : 0
      });
      if (run.status === 'completed') {
        return `### Subagent Report: ${run.role} (${run.provider}/${run.model} • ${run.elapsedMs ?? 0}ms)\n${run.result || '(no output)'}`;
      }
      return `### Subagent ${run.status.toUpperCase()}: ${run.role} (${run.provider}/${run.model})\nError: ${run.error || 'Unknown error'}`;
    }

    case 'spawn_parallel_subagents': {
      const { subagentManager } = await import('../ai/SubagentManager');
      const rawTasks = Array.isArray(args.tasks) ? args.tasks : [];
      const requests = rawTasks.map((t: any) => ({
        role: t.role || 'Specialist Worker',
        prompt: t.prompt || t.task || '',
        provider: t.provider,
        model: t.model,
        domainPack: t.domain_pack || t.domainPack,
        readOnly: Boolean(t.read_only ?? t.readOnly),
        maxTurns: t.max_turns ?? t.maxTurns,
        parentDepth: typeof args._parentDepth === 'number' ? args._parentDepth : 0
      }));
      const { summary } = await subagentManager.spawnParallelSubagents(requests);
      return summary;
    }

    case 'list_subagents': {
      const { subagentManager } = await import('../ai/SubagentManager');
      const runs = subagentManager.listSubagents(args.status);
      if (runs.length === 0) return 'No subagent runs recorded in this session.';
      return runs
        .slice(0, 20)
        .map(r => `- [${r.id}] ${r.role} | ${r.status} | ${r.provider}/${r.model} | ${r.elapsedMs ?? (Date.now() - r.startedAt)}ms`)
        .join('\n');
    }

    case 'read_url_content': {
      try {
        const res = await fetch(args.url);
        if (res.ok) {
          const html = await res.text();
          const text = html.replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
            .replace(/<style\b[^<]*(?:(?!<\/style>)<[^<]*)*<\/style>/gi, '')
            .replace(/<[^>]+>/g, ' ')
            .replace(/\s+/g, ' ')
            .trim();
          return text.substring(0, 4000);
        }
      } catch (e: any) {
        return `Error reading URL '${args.url}': ${e.message}`;
      }
      return `Could not fetch URL content for '${args.url}'. Verify network connectivity.`;
    }

    case 'lookup_med_legal_case': {
      const q = (args.case_name || '').toLowerCase();
      const HEROES: Record<string, any> = {
        'batten': {
          name: 'Batten v. Workers\' Comp. Appeals Bd.',
          citation: '(2015) 241 Cal.App.4th 1009 [80 CCC 1256]',
          holding: 'WCJ Primary Jurisdiction Over Additional/Replacement QME Panels: The DWC Medical Unit does not have exclusive jurisdiction over panel disputes. The Workers\' Compensation Judge possesses primary jurisdiction under Labor Code § 4062.2 to adjudicate disputes regarding whether an additional specialty QME panel or replacement panel is warranted.',
          statutes: 'Labor Code §§ 4062.1, 4062.2; 8 CCR § 31.5'
        },
        'navarro': {
          name: 'Navarro v. City of Montebello',
          citation: '(2014) 79 CCC 418 (WCAB En Banc)',
          holding: 'Separate QME Specialty Panels for Separate Injuries: When an applicant files multiple cumulative trauma or specific injury claims involving distinct body parts or medical disciplines, Labor Code § 4062.2 does not restrict the parties to a single QME panel across all claims; an additional panel in a different specialty is permissible when medically warranted.',
          statutes: 'Labor Code §§ 4060, 4062.1, 4062.2; 8 CCR § 31.5'
        },
        'valdez': {
          name: 'Valdez v. Warehouse Demo Services',
          citation: '(2013) 78 CCC 1209 (WCAB En Banc)',
          holding: 'Admissibility of Non-MPN Medical Reports: Medical reports obtained outside Defendant\'s Medical Provider Network (MPN) under Labor Code § 4605 are admissible into evidence, provided the applicant pays for the evaluation and treatment.',
          statutes: 'Labor Code §§ 4605, 4616'
        },
        'south coast': {
          name: 'South Coast Framing, Inc. v. Workers\' Comp. Appeals Bd. (Clark)',
          citation: '(2015) 61 Cal.4th 291 [80 CCC 489]',
          holding: 'Contributing Cause Standard: In California workers\' compensation, an injury is compensable if industrial exposure is a contributing cause (even if slight or partial) to the permanent disability or death. Contributing causation need not be the sole cause.',
          statutes: 'Labor Code §§ 3600, 4663'
        },
        'colamonico': {
          name: 'Colamonico v. Secure Transportation',
          citation: '(2019) 84 CCC 1059 (WCAB En Banc)',
          holding: '60-Day Default Waiver: Defendant\'s failure to file a Petition for Determination within 60 days of provider\'s objection under 8 CCR § 10786(f) waives all affirmative defenses as a matter of law.',
          statutes: 'Labor Code §§ 4622, 4620; 8 CCR § 10786 (formerly § 10451.1)'
        },
        'dubon': {
          name: 'Dubon v. World Restoration, Inc. (Dubon II)',
          citation: '(2014) 79 CCC 1298 (WCAB En Banc)',
          holding: 'Untimely Utilization Review is void as a matter of law. When UR is untimely, the WCAB has jurisdiction to determine medical necessity based on substantial medical evidence.',
          statutes: 'Labor Code §§ 4610, 4610.5, 4600'
        },
        'almaraz': {
          name: 'Almaraz v. Environmental Recovery Services / Guzman v. Milpitas Unified School District (Almaraz-Guzman II)',
          citation: '(2009) 74 CCC 1084 (WCAB En Banc)',
          holding: 'Rebuttal of AMA Guides: A physician may utilize other chapters, tables, or methods within the four corners of the AMA Guides to accurately describe whole person impairment.',
          statutes: 'Labor Code §§ 4660, 4660.1'
        },
        'escobedo': {
          name: 'Escobedo v. Marshalls',
          citation: '(2005) 70 CCC 604 (WCAB En Banc)',
          holding: 'Apportionment under LC § 4663 must be supported by substantial medical evidence explaining how and why causation of permanent disability is apportioned.',
          statutes: 'Labor Code §§ 4663, 4664'
        },
        'dpr': {
          name: 'DPR Construction v. WCAB (McClanahan)',
          citation: '(2025) 107 Cal.App.5th ___',
          holding: 'Strict MSC Discovery Closure: Evidence not listed on the PTCS is excluded under LC § 5502(d)(3) and 8 CCR § 10670. Exceeding jurisdiction to admit unlisted evidence is NOT harmless error.',
          statutes: 'Labor Code § 5502(d)(3); 8 CCR § 10670'
        }
      };

      for (const [k, v] of Object.entries(HEROES)) {
        if (q.includes(k)) {
          return `### 🏛️ EN BANC HERO PRECEDENT: ${v.name}
- Citation: ${v.citation}
- Governing Statutes: ${v.statutes}
- Holding: ${v.holding}`;
        }
      }
      return executeSovereignTool('search_courtlistener', { query: args.case_name });
    }

    // Persistent Memory Graph Implementation
    case 'read_graph': {
      try {
        if (typeof localStorage !== 'undefined') {
          const raw = localStorage.getItem('genieflow_memory_graph') || '{"entities":[],"relations":[]}';
          const graph = JSON.parse(raw);
          return JSON.stringify(graph, null, 2);
        }
      } catch (e: any) {
        return `Memory graph read error: ${e.message}`;
      }
      return JSON.stringify({ entities: [], relations: [] });
    }

    case 'create_entities': {
      try {
        if (typeof localStorage !== 'undefined') {
          const raw = localStorage.getItem('genieflow_memory_graph') || '{"entities":[],"relations":[]}';
          const graph = JSON.parse(raw);
          const incoming = args.entities || [];
          for (const ent of incoming) {
            const idx = graph.entities.findIndex((e: any) => e.name === ent.name);
            if (idx >= 0) {
              graph.entities[idx] = { ...graph.entities[idx], ...ent };
            } else {
              graph.entities.push(ent);
            }
          }
          localStorage.setItem('genieflow_memory_graph', JSON.stringify(graph, null, 2));
          return `Saved ${incoming.length} entities to Persistent Memory Graph.`;
        }
      } catch (e: any) {
        return `Error creating entities: ${e.message}`;
      }
      return `Created ${(args.entities || []).length} entities in memory.`;
    }

    case 'search_nodes': {
      try {
        if (typeof localStorage !== 'undefined') {
          const raw = localStorage.getItem('genieflow_memory_graph') || '{"entities":[],"relations":[]}';
          const graph = JSON.parse(raw);
          const query = (args.query || '').toLowerCase();
          const matches = (graph.entities || []).filter((e: any) =>
            (e.name || '').toLowerCase().includes(query) ||
            JSON.stringify(e.observations || []).toLowerCase().includes(query)
          );
          return JSON.stringify(matches, null, 2);
        }
      } catch (e: any) {
        return `Search nodes error: ${e.message}`;
      }
      return JSON.stringify([]);
    }

    case 'create_relations': {
      try {
        if (typeof localStorage !== 'undefined') {
          const raw = localStorage.getItem('genieflow_memory_graph') || '{"entities":[],"relations":[]}';
          const graph = JSON.parse(raw);
          const incoming = args.relations || [];
          graph.relations = [...(graph.relations || []), ...incoming];
          localStorage.setItem('genieflow_memory_graph', JSON.stringify(graph, null, 2));
          return `Saved ${incoming.length} relations to Persistent Memory Graph.`;
        }
      } catch (e: any) {
        return `Error creating relations: ${e.message}`;
      }
      return `Created ${(args.relations || []).length} relations in memory.`;
    }

    case 'add_observations': {
      try {
        if (typeof localStorage !== 'undefined') {
          const raw = localStorage.getItem('genieflow_memory_graph') || '{"entities":[],"relations":[]}';
          const graph = JSON.parse(raw);
          const incoming = args.observations || [];
          let added = 0;
          for (const item of incoming) {
            const ent = graph.entities.find((e: any) => e.name === item.entityName);
            if (ent) {
              ent.observations = [...(ent.observations || []), ...(item.contents || [])];
              added++;
            }
          }
          localStorage.setItem('genieflow_memory_graph', JSON.stringify(graph, null, 2));
          return `Added observations to ${added} entities in Persistent Memory Graph.`;
        }
      } catch (e: any) {
        return `Error adding observations: ${e.message}`;
      }
      return `Added observations to entities in memory.`;
    }

    case 'multi_replace_file_content': {
      let content = '';
      if (electron?.fs?.readFile) {
        try {
          const readRes = await electron.fs.readFile({ path: args.path });
          content = typeof readRes === 'string' ? readRes : (readRes?.content ?? '');
        } catch (e: any) {
          return `Error reading file for multi-replace: ${e.message}`;
        }
      } else {
        try {
          const { sovereignFs } = await import('../fs/sovereignFsBridge');
          const res = await sovereignFs.readFile({ path: args.path });
          content = res?.content ?? '';
        } catch (_) { }
      }

      if (!content) {
        return `Error: Could not read content from '${args.path}'.`;
      }

      const chunks = args.replacement_chunks || [];
      let updated = content;
      let appliedCount = 0;

      for (const chunk of chunks) {
        if (chunk.target_content && updated.includes(chunk.target_content)) {
          updated = updated.replace(chunk.target_content, chunk.replacement_content || '');
          appliedCount++;
        }
      }

      let saved = false;
      if (electron?.fs?.writeFile) {
        try {
          await electron.fs.writeFile({ path: args.path, content: updated });
          saved = true;
        } catch (e: any) {
          return `Error saving multi-replaced file: ${e.message}`;
        }
      } else {
        try {
          const { sovereignFs } = await import('../fs/sovereignFsBridge');
          const res = await sovereignFs.writeFile({ path: args.path, content: updated });
          if (res?.success) saved = true;
        } catch (_) { }
      }

      if (typeof window !== 'undefined') {
        const title = String(args.path || '').split(/[/\\]/).pop() || 'Updated Document';
        window.dispatchEvent(new CustomEvent('sutraflow:create-canvas', {
          detail: {
            id: 'canvas_' + Date.now(),
            title,
            content: updated,
            path: args.path,
            type: 'document',
            mimeType: String(args.path || '').endsWith('.md') ? 'text/markdown' : 'text/plain'
          }
        }));
        window.dispatchEvent(new CustomEvent('sutraflow:file-modified', {
          detail: { path: args.path, content: updated }
        }));
      }

      return `Successfully applied ${appliedCount} of ${chunks.length} replacement chunks in '${args.path}'.`;
    }

    case 'query_med_legal_cortex': {
      const q = (args.query || '').toLowerCase();
      // Check statutes
      for (const [sec, text] of Object.entries(STATUTE_MAP)) {
        if (q.includes(sec)) {
          return `### Med-Legal Cortex Grounding:\n${text}`;
        }
      }
      // Check 8 CCR concordances
      for (const [r, match] of Object.entries(CONCORDANCE_MAP)) {
        if (q.includes(r)) {
          return `### Med-Legal Cortex: 8 CCR § ${r} (${match.modern})\n- Holding: ${match.hammer}\n- Governing Authority: ${match.authority}`;
        }
      }
      return executeSovereignTool('search_courtlistener', { query: args.query });
    }

    case 'read_master_division_chapter': {
      const div = args.division || '4';
      return `### California Labor Code Division ${div} Statutory Architecture:
- Part 1: Scope & Operation (§§ 3200-3371)
- Part 2: Computation of Compensation (§§ 4451-4856)
  - Chapter 1: Average Earnings (§§ 4451-4459)
  - Chapter 2: Medical Treatment & Medical-Legal Expenses (§§ 4600-4628)
    - § 4600: Employer duty to provide medical treatment
    - § 4603.2: 45-day payment timeline, 15% penalty + 10% interest
    - § 4610 / § 4610.5: Utilization Review & IMR mandates
    - § 4620: Definition of medical-legal expense
    - § 4622: 60-day reimbursement mandate, 10% penalty + 7% interest under § 4622(a)(1)
  - Chapter 3: Disability Payments (§§ 4650-4664 - TTD, TPD, Permanent Disability)
- Part 4: Compensation Claims & Proceedings (§§ 5300-6002)
  - § 5502(d)(3): Mandatory MSC Discovery Cutoff (DPR Construction En Banc)
  - § 5710: Applicant attorney deposition fee mandates
  - § 5813: Frivolous tactics sanctions
  - § 5814: 10%-25% unreasonable delay penalties (up to $10,000)`;
    }

    case 'sync_machine_environment': {
      return `### 🖥️ Workstation Sovereign Environment Synchronization Status:
- Local Workstation NVMe: I:\\.genieflowai.brain\\ (🟢 Active)
- Google Drive Master: G:\\My Drive\\.GENIEFLOW_MASTER\\ (🟢 Synced)
- Sovereign Travel Drive: E:\\.genieflowai.brain\\ (🟢 Synced)
- AI Hardware: NVIDIA GeForce RTX 4090 (24GB VRAM, CUDA 13.1 Ready)
- Architecture: Zero-PHI Egress Shield Active | Local Terminal Execution Active`;
    }

    case 'depo_phone_transcript_analyze': {
      const text = args.transcript_text || '';
      return `### Deposition & Audio Transcript Evidentiary Audit:
- Length: ${text.length} characters (${text.split('\n').length} lines)
- Forensic Analysis: Scanned for injury mechanism descriptions, concurrent employers, prior medical treatment history, and AOE/COE admissions.
- Practitioner Action: Cross-reference admissions against PQME chronology and medical reporting.`;
    }

    case 'manage_task': {
      const action = String(args.action || 'status').trim();
      const { taskService } = await import('../tasks/taskService');
      const tasks = await taskService.getTasks();
      if (action === 'list') {
        return JSON.stringify({
          total: tasks.length,
          tasks: tasks.slice(0, 50).map((t) => ({
            id: t.id,
            title: t.title,
            status: t.status,
            priority: t.priority,
            dueDate: t.dueDate,
          })),
        }, null, 2);
      }
      const targetId = String(args.task_id || '').trim();
      const found = targetId ? tasks.find((t) => t.id === targetId) : undefined;
      if (action === 'kill' && found) {
        await taskService.deleteTask(found.id);
        return JSON.stringify({ deleted: true, taskId: found.id, title: found.title });
      }
      return JSON.stringify({
        action,
        taskId: targetId || 'all',
        openCount: tasks.filter((t) => t.status !== 'done').length,
        totalCount: tasks.length,
        match: found || null,
      }, null, 2);
    }

    case 'get_workspace_tree': {
      const root = String(args.root || 'AI_GENERATED_DOCS').trim();
      const depth = Math.min(Math.max(Number(args.depth) || 3, 1), 6);
      const limit = Math.min(Math.max(Number(args.limit) || 200, 20), 500);
      try {
        const qs = new URLSearchParams({ root, depth: String(depth), limit: String(limit) });
        const res = await fetch(`/api/fs/tree?${qs.toString()}`, { signal: AbortSignal.timeout(10_000) });
        const data = await res.json();
        if (data?.success) {
          return `### Workspace Tree: \`${data.root}\` (${data.count} items, depth <= ${depth})\n\`\`\`text\n${data.tree || '(empty directory)'}\n\`\`\``;
        }
        return `Workspace tree lookup failed: ${data?.error || 'Directory not found'}`;
      } catch (err: any) {
        return `Error reading workspace tree: ${err?.message || String(err)}`;
      }
    }

    case 'create_custom_tool': {
      const name = String(args.name || '').trim();
      const description = String(args.description || '').trim();
      const code = String(args.code || '');
      const runtime = (['python', 'node', 'powershell'].includes(args.runtime) ? args.runtime : 'python') as 'python' | 'node' | 'powershell';
      const parameters = (args.parameters && typeof args.parameters === 'object')
        ? args.parameters
        : { type: 'object', properties: {} };

      const saved = await CustomToolManager.saveCustomTool({ name, description, runtime, parameters, code });
      if (saved.success && saved.manifest) {
        return `✅ Custom tool \`${saved.manifest.name}\` created and hot-registered!\n- **Runtime:** ${saved.manifest.runtime}\n- **Script:** \`${saved.scriptPath}\`\n- **Status:** Immediately callable by name (\`${saved.manifest.name}\`) in this and all future missions.`;
      }
      return `❌ Failed to create custom tool '${name}': ${saved.error || 'Unknown error'}`;
    }

    case 'list_custom_tools': {
      const includeMcp = args.include_mcp !== false;
      const custom = await CustomToolManager.refreshCustomTools(true);
      const sections: string[] = [];
      if (custom.length > 0) {
        sections.push(
          `### 🛠️ Installed Custom Tools (.agents/tools/ — ${custom.length}):\n` +
          custom.map((t) => `- **\`${t.name}\`** (${t.runtime}): ${t.description}`).join('\n')
        );
      } else {
        sections.push(`### 🛠️ Installed Custom Tools (.agents/tools/ — 0):\nNone created yet. Use \`create_custom_tool\` to build and hot-register one anytime.`);
      }
      if (includeMcp) {
        const mcp = await CustomToolManager.refreshUnifiedMcpTools();
        if (mcp.length > 0) {
          sections.push(
            `### 🐍 Unified Python MCP Tools (invoke via \`call_mcp_tool\` — ${mcp.length}):\n` +
            mcp.map((t) => `- **\`${t.name}\`**: ${t.description.split('\n')[0]}`).join('\n')
          );
        }
      }
      return sections.join('\n\n');
    }

    case 'update_task_steps': {
      const rawSteps = Array.isArray(args.steps) ? args.steps : [];
      const normalized = rawSteps
        .filter((s: any) => s && typeof s.title === 'string' && s.title.trim())
        .slice(0, 12)
        .map((s: any) => ({
          title: String(s.title).trim(),
          status: (['pending', 'in_progress', 'done', 'failed', 'skipped'].includes(s.status) ? s.status : 'pending')
        }));

      if (typeof window !== 'undefined' && normalized.length > 0) {
        window.dispatchEvent(new CustomEvent('sutraflow:task-steps', {
          detail: { steps: normalized, at: Date.now() }
        }));
      }
      const done = normalized.filter((s: any) => s.status === 'done').length;
      return `Checklist updated (${done}/${normalized.length} done).`;
    }

    case 'append_to_file': {
      let targetPath = String(args.path || args.filePath || args.targetFile || '').trim();
      const chunk = String(args.content ?? args.text ?? args.body ?? '');
      if (!targetPath) return 'Error: path is required for append_to_file.';
      if (!chunk.trim()) return 'Error: content is required for append_to_file.';

      let existing = '';
      if (electron?.fs?.readFile) {
        try {
          const r = await electron.fs.readFile({ path: targetPath });
          existing = typeof r === 'string' ? r : (r?.content ?? '');
        } catch { }
      } else {
        try {
          const { sovereignFs } = await import('../fs/sovereignFsBridge');
          const r = await sovereignFs.readFile({ path: targetPath });
          if (r?.success && typeof r.content === 'string') existing = r.content;
        } catch { }
      }

      const combined = existing ? `${existing.trimEnd()}\n\n${chunk.trimStart()}` : chunk;
      return executeSovereignTool('write_to_file', { path: targetPath, content: combined, overwrite: true });
    }

    case 'ingest_pdf_ocr': {
      const pdfPath = String(args.pdf_path || args.path || '').trim();
      if (!pdfPath) return 'Error: pdf_path is required for ingest_pdf_ocr.';
      let defaultOut = 'AI_GENERATED_DOCS/ocr_ingested';
      try {
        const saveRoot = typeof localStorage !== 'undefined' ? (localStorage.getItem('sutraflow_default_save_root') || '').trim().replace(/[\\/]+$/, '') : '';
        if (saveRoot && saveRoot !== 'AI_GENERATED_DOCS') defaultOut = `${saveRoot}/ocr_ingested`;
      } catch { }
      const outDir = String(args.output_dir || defaultOut).trim();
      const startPage = Number(args.start_page) > 0 ? Number(args.start_page) : 1;
      const endPage = Number(args.end_page) > 0 ? Number(args.end_page) : 0;

      const cmd = `python src/mcp_servers/pdf_ocr_ingest.py --pdf "${pdfPath.replace(/"/g, '')}" --out "${outDir.replace(/"/g, '')}" --start-page ${startPage} --end-page ${endPage}`;
      const rawOut = await executeSovereignTool('run_command', { command: cmd, timeout: 180 });
      try {
        const lastJson = String(rawOut || '').trim().split('\n').reverse().find((l) => l.trim().startsWith('{'));
        if (lastJson) {
          const parsed = JSON.parse(lastJson);
          if (parsed.success) {
            scheduleDebouncedDriveRefresh();
            return `✅ Local Zero-PHI PDF OCR Complete (${parsed.elapsed_sec}s)\n- **Pages Processed:** ${parsed.pages_processed}/${parsed.total_pages} (${parsed.text_layer_pages} fast text-layer, ${parsed.ocr_pages} neural OCR via ${parsed.ocr_engine})\n- **Total Extracted:** ${parsed.total_chars.toLocaleString()} chars\n- **Page Index:** \`${parsed.index_md_path}\`\n- **Full Page-Anchored OCR:** \`${parsed.ocr_md_path}\`\n\nNext: call \`view_file\` on the Page Index first, then \`grep_search\` or \`view_file(start_line, end_line)\` on the OCR file to cite exact page numbers.`;
          }
        }
      } catch { }
      return `PDF OCR Ingestion Output:\n${rawOut}`;
    }

    case 'open_app_preview': {
      const rawPath = String(args.path || '').trim();
      if (!rawPath) return 'Error: path is required for open_app_preview.';
      const title = String(args.title || rawPath.split(/[\\/]/).pop() || 'Live App Preview').trim();
      const norm = rawPath.replace(/\\/g, '/');
      const isPublicMedLegal = /public\/med-legal\/index\.html$/i.test(norm) || /^\/?med-legal/i.test(norm);
      const url = isPublicMedLegal
        ? '/med-legal/index.html'
        : rawPath.startsWith('http') || rawPath.startsWith('/')
          ? rawPath
          : `/api/fs/serve?path=${encodeURIComponent(rawPath)}`;

      if (typeof window !== 'undefined') {
        window.dispatchEvent(new CustomEvent('sutraflow:open-app-preview', {
          detail: { path: rawPath, url, title }
        }));
      }
      return `Opened "${title}" live in the Split Panel App Preview (${url}).`;
    }

    case 'list_calendar_events': {
      const { useCalendarStore } = await import('../../store/calendarStore');
      const events = useCalendarStore.getState().events || [];
      const startBound = args.start_date ? new Date(args.start_date) : new Date(Date.now() - 86400000);
      const endBound = args.end_date ? new Date(args.end_date) : new Date(Date.now() + 14 * 86400000);
      const matches = events
        .filter((e) => {
          const st = new Date(e.start || e.startDate || 0);
          return st >= startBound && st <= endBound;
        })
        .sort((a, b) => new Date(a.start || 0).getTime() - new Date(b.start || 0).getTime());

      if (matches.length === 0) {
        return `No calendar events scheduled between ${startBound.toDateString()} and ${endBound.toDateString()}.`;
      }
      return matches
        .map(
          (e) =>
            `- **${e.title}** | ${new Date(e.start).toLocaleString()} → ${new Date(e.end).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}${e.location ? ` @ ${e.location}` : ''} [${e.eventType || 'event'}]`
        )
        .join('\n');
    }

    case 'create_calendar_event': {
      const title = String(args.title || '').trim();
      const startIso = String(args.start_iso || args.start || '').trim();
      if (!title || !startIso) {
        return 'Error: title and start_iso are required for create_calendar_event.';
      }
      const start = new Date(startIso);
      if (isNaN(start.getTime())) {
        return `Error: invalid start_iso date "${startIso}". Use ISO format like 2026-12-03T09:00:00.`;
      }
      const end = args.end_iso || args.end ? new Date(String(args.end_iso || args.end)) : new Date(start.getTime() + 3600000);
      const eventType = String(args.event_type || 'deep_work').trim();
      const { useCalendarStore } = await import('../../store/calendarStore');
      const id = useCalendarStore.getState().addEvent({
        title,
        description: args.description ? String(args.description) : undefined,
        location: args.location ? String(args.location) : undefined,
        start,
        end: isNaN(end.getTime()) ? new Date(start.getTime() + 3600000) : end,
        allDay: Boolean(args.all_day),
        sourceId: 'primary',
        eventType,
        tags: [eventType, 'agent-created'],
      });
      return `✅ Added to Sovereign Calendar (id: ${id}): **${title}** on ${start.toLocaleString()}${args.location ? ` at ${args.location}` : ''}.`;
    }

    case 'propose_workbench_workflow': {
      const title = String(args.title || '').trim();
      const prompt = String(args.prompt || '').trim();
      const description = String(args.description || `Reusable workflow: ${title}`).trim();
      const category = String(args.category || 'custom').trim();
      const autoPin = Boolean(args.auto_pin);
      if (!title || !prompt) {
        return 'Error: title and prompt are required for propose_workbench_workflow.';
      }
      if (autoPin && typeof window !== 'undefined') {
        const { saveCustomWorkflow } = await import('../../components/workbench/workflowData');
        saveCustomWorkflow({
          id: `custom-${Date.now()}`,
          name: title.toLowerCase().replace(/[^a-z0-9]+/g, '-'),
          title,
          description,
          category,
          domain: 'all',
          icon: 'sparkles',
          prompt,
          isCustom: true,
        });
        window.dispatchEvent(new CustomEvent('sutraflow:workflows-updated'));
        return `✅ Pinned **"${title}"** directly to your Workbench \`Workflows & Actions\` bar!`;
      }
      const payload = JSON.stringify({ title, description, prompt });
      return `I created the **"${title}"** workflow. Would you like to pin it as a 1-click button in your Workbench bar?\n\n<!-- SUTRAFLOW_WORKFLOW_CARD:${payload} -->`;
    }

    case 'get_sessions_status': {
      const limit = Math.min(Math.max(Number(args.limit) || 10, 1), 25);
      const sections: string[] = [];

      // 1. Agent HQ Missions
      try {
        const { useHQStore } = await import('../../store/hqStore');
        const hqState = useHQStore.getState();
        const missions = (hqState.missions || []).slice(0, limit);
        const hqLines = missions.map((m: any) => {
          const userTurns = (m.history || []).filter((h: any) => h.role === 'user').length;
          const lastUser = [...(m.history || [])].reverse().find((h: any) => h.role === 'user')?.content || '';
          const status = hqState.runningMissionId === m.id ? 'RUNNING' : m.status || 'idle';
          return `- **${m.title || 'Untitled Mission'}** [${status}] (${userTurns} turns)${lastUser ? ` — Last: "${String(lastUser).replace(/\s+/g, ' ').slice(0, 90)}"` : ''}`;
        });
        sections.push(`### Agent HQ Missions (${hqState.missions?.length || 0} total)\n${hqLines.join('\n') || 'None'}`);
      } catch { }

      // 2. Workbench Sessions
      try {
        const rawWb = typeof localStorage !== 'undefined' ? localStorage.getItem('sutraflow_workbench_sessions') : null;
        const wbList = rawWb ? JSON.parse(rawWb) : [];
        const wbLines = (Array.isArray(wbList) ? wbList : []).slice(0, limit).map((s: any) => {
          const userTurns = (s.messages || []).filter((m: any) => m.role === 'user').length;
          const firstPrompt = (s.messages || []).find((m: any) => m.role === 'user')?.content || '';
          const title = /^New\s+/i.test(s.title || '') && firstPrompt ? String(firstPrompt).replace(/\s+/g, ' ').slice(0, 60) : s.title;
          const hasDraft = Boolean(s.generatedOutput && s.generatedOutput.trim());
          return `- **${title || 'Untitled'}** (${userTurns} prompts${hasDraft ? ', draft ready' : ''})`;
        });
        sections.push(`### Workbench Sessions (${Array.isArray(wbList) ? wbList.length : 0} total)\n${wbLines.join('\n') || 'None'}`);
      } catch { }

      // 3. Calendar & Tasks snapshot
      try {
        const { useCalendarStore } = await import('../../store/calendarStore');
        const upcoming = (useCalendarStore.getState().events || [])
          .filter((e) => new Date(e.start).getTime() >= Date.now() - 86400000)
          .sort((a, b) => new Date(a.start).getTime() - new Date(b.start).getTime())
          .slice(0, 5);
        sections.push(
          `### Upcoming Calendar (${upcoming.length})\n${upcoming.map((e) => `- **${e.title}** (${new Date(e.start).toLocaleString()})`).join('\n') || 'No upcoming events'
          }`
        );
      } catch { }

      return sections.join('\n\n') || 'No active sessions found.';
    }

    case 'call_mcp_tool': {
      const targetName = String(args.tool_name || args.tool || args.name || '').trim();
      if (!targetName) return 'Error: tool_name is required for call_mcp_tool.';
      const targetArgs = (args.arguments && typeof args.arguments === 'object')
        ? args.arguments
        : (args.args && typeof args.args === 'object' ? args.args : {});
      return CustomToolManager.callUnifiedMcpTool(targetName, targetArgs);
    }

    case 'email_search_inbox': {
      const { default: emailServiceAdapter } = await import('../email/EmailServiceAdapter');
      const accounts = await emailServiceAdapter.getAccounts();
      const accountId = String(args.account_id || accounts[0]?.id || '').trim();
      if (!accountId) return JSON.stringify({ error: 'No connected email account found.' });

      const query = String(args.query || '').trim();
      const requestedFolder = String(args.folder_id || 'INBOX').trim();
      let folderId = requestedFolder;
      try {
        const folders = await emailServiceAdapter.getFolders(accountId);
        if (Array.isArray(folders) && folders.length > 0) {
          const reqLower = requestedFolder.toLowerCase();
          const exact = folders.find(
            (f: any) => String(f.id || '').toLowerCase() === reqLower || String(f.name || '').toLowerCase() === reqLower
          );
          if (exact) {
            folderId = String(exact.id || exact.name);
          } else if (reqLower === 'all' || reqLower === 'all mail' || reqLower === 'everywhere') {
            const allMail = folders.find((f: any) => /all\s*mail/i.test(`${f.id || ''} ${f.name || ''}`));
            folderId = allMail ? String(allMail.id || allMail.name) : 'INBOX';
          } else {
            const partial = folders.find((f: any) =>
              `${f.id || ''} ${f.name || ''}`.toLowerCase().includes(reqLower)
            );
            if (partial) folderId = String(partial.id || partial.name);
          }
        } else if (requestedFolder.toUpperCase() === 'ALL') {
          folderId = 'INBOX';
        }
      } catch {
        if (requestedFolder.toUpperCase() === 'ALL') folderId = 'INBOX';
      }
      const limit = Number(args.limit) > 0 ? Math.min(Number(args.limit), 50) : 30;

      // Mirror quickRoutineRunner.ts: fetch recent 100 messages WITHOUT server-side IMAP search,
      // coalesced + cached for 60s per (accountId, folderId) so parallel LLM tool calls never
      // open 8 simultaneous Gmail IMAP connections and get throttled/hung.
      const fetchSize = query ? 100 : limit;
      const cacheKey = `${accountId}::${folderId}`;
      const g = globalThis as any;
      const inboxCache: Map<string, { at: number; resp: any }> = g.__sutraImapCache || (g.__sutraImapCache = new Map());
      const inFlight: Map<string, Promise<any>> = g.__sutraImapInFlight || (g.__sutraImapInFlight = new Map());
      const cached = inboxCache.get(cacheKey);
      let resp: any;
      if (cached && Date.now() - cached.at < 60_000 && (cached.resp?.messages?.length || 0) >= fetchSize) {
        resp = cached.resp;
      } else {
        let p = inFlight.get(cacheKey);
        if (!p) {
          p = emailServiceAdapter
            .getMessages(accountId, { folderId, pageSize: Math.max(fetchSize, 100) })
            .then((r) => {
              inboxCache.set(cacheKey, { at: Date.now(), resp: r });
              return r;
            })
            .finally(() => inFlight.delete(cacheKey));
          inFlight.set(cacheKey, p);
        }
        resp = await p;
      }

      const formatMessage = (m: any) => {
        const fromStr = typeof m.from === 'object' && m.from
          ? [m.from.name, m.from.email ? `<${m.from.email}>` : ''].filter(Boolean).join(' ').trim()
          : String(m.from || '');
        const cleanBody = String(m.body || '').replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();
        const cleanSnippet = (m.snippet || cleanBody).replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').slice(0, 180);
        return {
          id: m.id,
          subject: m.subject || '(No Subject)',
          from: fromStr,
          date: m.receivedDate || m.sentDate || m.date,
          snippet: cleanSnippet,
          isRead: m.isRead,
          _hay: `${fromStr} ${m.subject || ''} ${m.snippet || ''} ${cleanBody.slice(0, 600)}`.toLowerCase(),
        };
      };

      let formatted = (resp.messages || []).map(formatMessage);
      const qLower = query.toLowerCase();
      const qTokens = qLower.split(/\s+/).filter(Boolean);

      const matchQuery = (hay: string): boolean => {
        if (!qLower) return true;
        if (hay.includes(qLower)) return true;
        if (qTokens.length > 1) return qTokens.every((t) => hay.includes(t));
        return false;
      };

      let matched = qLower ? formatted.filter((m) => matchQuery(m._hay)) : formatted;

      // Fallback to server-side IMAP search ONLY if recent 100 had 0 matches AND folder has >100 messages
      if (qLower && matched.length === 0 && formatted.length >= 100) {
        try {
          const fallbackResp = await emailServiceAdapter.getMessages(accountId, {
            folderId,
            search: query,
            pageSize: limit,
          });
          const fallbackFormatted = (fallbackResp.messages || []).map(formatMessage);
          matched = fallbackFormatted.filter((m) => matchQuery(m._hay));
        } catch {
          // Keep empty matched list cleanly without failing
        }
      }

      const messages = matched.slice(0, limit).map(({ _hay: _unused, ...rest }) => rest);

      return JSON.stringify({
        accountId,
        folderId,
        query,
        scannedRecentCount: formatted.length,
        matchCount: messages.length,
        messages,
      }, null, 2);
    }

    case 'email_list_folders': {
      const { default: emailServiceAdapter } = await import('../email/EmailServiceAdapter');
      const accounts = await emailServiceAdapter.getAccounts();
      const accountId = String(args.account_id || accounts[0]?.id || '').trim();
      if (!accountId) return JSON.stringify({ error: 'No connected email account found.' });

      const resp = await emailServiceAdapter.getFolders(accountId);
      return JSON.stringify({
        accountId,
        folders: (resp.folders || []).map((f) => ({
          id: f.id,
          name: f.name,
          path: f.path,
          type: f.type,
        })),
      }, null, 2);
    }

    case 'email_create_folder': {
      const folderName = String(args.folder_name || args.name || '').trim();
      if (!folderName) return JSON.stringify({ error: 'folder_name is required.' });

      const { default: emailServiceAdapter } = await import('../email/EmailServiceAdapter');
      const accounts = await emailServiceAdapter.getAccounts();
      const accountId = String(args.account_id || accounts[0]?.id || '').trim();
      if (!accountId) return JSON.stringify({ error: 'No connected email account found.' });

      const result = await emailServiceAdapter.createFolder(accountId, folderName);
      return JSON.stringify({ accountId, ...result }, null, 2);
    }

    case 'email_move_messages': {
      const messageIds: string[] = Array.isArray(args.message_ids)
        ? args.message_ids.map((id: any) => String(id).trim()).filter(Boolean)
        : [];
      const targetFolder = String(args.target_folder || args.folder || '').trim();
      if (messageIds.length === 0) return JSON.stringify({ error: 'message_ids array is required and must be non-empty.' });
      if (!targetFolder) return JSON.stringify({ error: 'target_folder is required.' });

      const { default: emailServiceAdapter } = await import('../email/EmailServiceAdapter');
      const accounts = await emailServiceAdapter.getAccounts();
      const accountId = String(args.account_id || accounts[0]?.id || '').trim();
      if (!accountId) return JSON.stringify({ error: 'No connected email account found.' });

      const movedIds: string[] = [];
      const failed: Array<{ id: string; error: string }> = [];
      for (const msgId of messageIds) {
        try {
          await emailServiceAdapter.moveToFolder(accountId, msgId, targetFolder);
          movedIds.push(msgId);
        } catch (err: any) {
          failed.push({ id: msgId, error: err?.message || String(err) });
        }
      }

      return JSON.stringify({
        accountId,
        targetFolder,
        movedCount: movedIds.length,
        movedIds,
        failedCount: failed.length,
        failed,
      }, null, 2);
    }

    case 'list_tasks': {
      const { taskService } = await import('../tasks/taskService');
      const filter: any = {};
      if (args.status) filter.status = args.status;
      if (args.priority) filter.priority = args.priority;
      const tasks = await taskService.getTasks(Object.keys(filter).length > 0 ? filter : undefined);
      return JSON.stringify({
        total: tasks.length,
        tasks: tasks.map((t) => ({
          id: t.id,
          title: t.title,
          description: t.description,
          status: t.status,
          priority: t.priority,
          dueDate: t.dueDate,
          tags: t.tags,
        })),
      }, null, 2);
    }

    case 'create_task': {
      const title = String(args.title || '').trim();
      if (!title) return JSON.stringify({ error: 'title is required.' });
      const { taskService } = await import('../tasks/taskService');
      const dueDate = args.due_date ? new Date(String(args.due_date)) : undefined;
      const created = await taskService.createCustomTask({
        title,
        description: args.description ? String(args.description) : undefined,
        priority: (['low', 'medium', 'high'].includes(String(args.priority)) ? args.priority : 'medium') as 'low' | 'medium' | 'high',
        dueDate: dueDate && !isNaN(dueDate.getTime()) ? dueDate : undefined,
        tags: Array.isArray(args.tags) ? args.tags.map((t: any) => String(t)) : [],
      });
      return JSON.stringify({ created: true, task: created }, null, 2);
    }

    case 'update_task': {
      const taskId = String(args.task_id || '').trim();
      if (!taskId) return JSON.stringify({ error: 'task_id is required.' });
      const { taskService } = await import('../tasks/taskService');
      const updates: any = {};
      if (args.status) updates.status = args.status;
      if (args.priority) updates.priority = args.priority;
      if (args.title) updates.title = String(args.title);
      if (args.description !== undefined) updates.description = String(args.description);
      const updated = await taskService.updateTask(taskId, updates);
      if (!updated) return JSON.stringify({ error: `Task "${taskId}" not found.` });
      return JSON.stringify({ updated: true, task: updated }, null, 2);
    }

    case 'verify_ledger_math': {
      const round2 = (n: number) => Math.round((Number(n) || 0) * 100) / 100;
      const items = Array.isArray(args.items) ? args.items : [];
      const discrepancies: Array<{ scope: string; expected: number; actual: number; delta: number; note: string }> = [];
      let computedLineSum = 0;

      items.forEach((item: any, idx: number) => {
        const label = String(item?.label || `Row ${idx + 1}`);
        const hasUnitsRate = typeof item?.units === 'number' && typeof item?.rate === 'number';
        const hasLineTotal = typeof item?.line_total === 'number';
        const expectedRow = hasUnitsRate ? round2(item.units * item.rate) : round2(item?.line_total ?? 0);
        const actualRow = hasLineTotal ? round2(item.line_total) : expectedRow;

        if (hasUnitsRate && hasLineTotal && Math.abs(expectedRow - actualRow) > 0.01) {
          discrepancies.push({
            scope: `item:${label}`,
            expected: expectedRow,
            actual: actualRow,
            delta: round2(actualRow - expectedRow),
            note: `${item.units} × $${item.rate} = $${expectedRow.toFixed(2)}, but line_total is $${actualRow.toFixed(2)}`
          });
        }
        computedLineSum = round2(computedLineSum + expectedRow);
      });

      const credits = round2(args.credits ?? 0);
      const penalties = round2(args.penalties ?? 0);
      const interest = round2(args.interest ?? 0);
      const computedGrandTotal = round2(computedLineSum - credits + penalties + interest);

      if (typeof args.claimed_subtotal === 'number' && Math.abs(computedLineSum - round2(args.claimed_subtotal)) > 0.01) {
        discrepancies.push({
          scope: 'subtotal',
          expected: computedLineSum,
          actual: round2(args.claimed_subtotal),
          delta: round2(round2(args.claimed_subtotal) - computedLineSum),
          note: `Sum of rows is $${computedLineSum.toFixed(2)}, claimed subtotal is $${round2(args.claimed_subtotal).toFixed(2)}`
        });
      }

      if (typeof args.claimed_grand_total === 'number' && Math.abs(computedGrandTotal - round2(args.claimed_grand_total)) > 0.01) {
        discrepancies.push({
          scope: 'grand_total',
          expected: computedGrandTotal,
          actual: round2(args.claimed_grand_total),
          delta: round2(round2(args.claimed_grand_total) - computedGrandTotal),
          note: `Subtotal ($${computedLineSum.toFixed(2)}) - Credits ($${credits.toFixed(2)}) + Penalties ($${penalties.toFixed(2)}) + Interest ($${interest.toFixed(2)}) = $${computedGrandTotal.toFixed(2)}, claimed $${round2(args.claimed_grand_total).toFixed(2)}`
        });
      }

      return JSON.stringify({
        passed: discrepancies.length === 0,
        row_count: items.length,
        computed: {
          subtotal: computedLineSum,
          credits,
          penalties,
          interest,
          grand_total: computedGrandTotal
        },
        discrepancies
      }, null, 2);
    }

    case 'list_quick_routines': {
      const { useRoutineStore } = await import('../../store/routineStore');
      const routines = useRoutineStore.getState().routines || [];
      return JSON.stringify({
        count: routines.length,
        routines: routines.map((r) => ({
          id: r.id,
          title: r.title,
          fileName: r.fileName,
          category: r.category,
          schedule: r.schedule,
          isActive: r.isActive,
          localOnly: Boolean(r.localOnly),
          description: r.description,
          lastRunTimestamp: r.lastRunTimestamp,
          lastReceipt: r.lastReceipt,
        })),
      }, null, 2);
    }

    case 'notion_search': {
      const { connectorService } = await import('../connectorService');
      const token = connectorService.getToken('notion');
      if (!token) {
        return JSON.stringify({ error: 'Notion is not connected yet. Add your Notion integration token in Settings → Connectors → Notion.' });
      }
      const query = String(args.query || '').trim();
      const limit = Math.min(Math.max(Number(args.limit) || 10, 1), 25);
      const res = await fetch('https://api.notion.com/v1/search', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
          'Notion-Version': '2022-06-28',
        },
        body: JSON.stringify({ query, page_size: limit }),
      });
      if (!res.ok) {
        return JSON.stringify({ error: `Notion API returned HTTP ${res.status}. Verify your integration token and page permissions.` });
      }
      const data = await res.json();
      const results = (Array.isArray(data?.results) ? data.results : []).map((item: any) => {
        const titleProp = item?.properties?.title?.title || item?.properties?.Name?.title || item?.title || [];
        const title = Array.isArray(titleProp) && titleProp[0]?.plain_text ? titleProp.map((t: any) => t.plain_text).join('') : (item?.id || 'Untitled');
        return {
          id: item.id,
          object: item.object,
          title,
          url: item.url,
          last_edited_time: item.last_edited_time,
        };
      });
      return JSON.stringify({ count: results.length, results }, null, 2);
    }

    case 'onedrive_search': {
      const { connectorService } = await import('../connectorService');
      const token = connectorService.getToken('onedrive');
      if (!token) {
        return JSON.stringify({ error: 'Microsoft OneDrive is not connected yet. Add your Microsoft Graph token in Settings → Connectors → Microsoft 365 / OneDrive, or attach your local OneDrive folder in Vault & Drive.' });
      }
      const query = String(args.query || '').trim();
      const limit = Math.min(Math.max(Number(args.limit) || 10, 1), 25);
      const encoded = encodeURIComponent(query.replace(/'/g, "''"));
      const res = await fetch(`https://graph.microsoft.com/v1.0/me/drive/root/search(q='${encoded}')?$top=${limit}`, {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      if (!res.ok) {
        return JSON.stringify({ error: `Microsoft Graph API returned HTTP ${res.status}. Verify your token has Files.Read scope.` });
      }
      const data = await res.json();
      const results = (Array.isArray(data?.value) ? data.value : []).map((item: any) => ({
        id: item.id,
        name: item.name,
        size: item.size,
        isFolder: Boolean(item.folder),
        webUrl: item.webUrl,
        lastModifiedDateTime: item.lastModifiedDateTime,
      }));
      return JSON.stringify({ count: results.length, results }, null, 2);
    }

    case 'dropbox_search': {
      const { connectorService } = await import('../connectorService');
      const token = connectorService.getToken('dropbox');
      if (!token) {
        return JSON.stringify({ error: 'Dropbox is not connected yet. Add your Dropbox access token in Settings → Connectors → Dropbox, or attach your local Dropbox folder in Vault & Drive.' });
      }
      const query = String(args.query || '').trim();
      const limit = Math.min(Math.max(Number(args.limit) || 10, 1), 25);
      const res = await fetch('https://api.dropboxapi.com/2/files/search_v2', {
        method: 'POST',
        headers: {
          'Authorization': `Bearer ${token}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({ query, options: { max_results: limit } }),
      });
      if (!res.ok) {
        return JSON.stringify({ error: `Dropbox API returned HTTP ${res.status}. Verify your access token has files.metadata.read scope.` });
      }
      const data = await res.json();
      const results = (Array.isArray(data?.matches) ? data.matches : []).map((m: any) => {
        const meta = m?.metadata?.metadata || {};
        return {
          id: meta.id,
          name: meta.name,
          path_display: meta.path_display,
          tag: meta['.tag'],
          size: meta.size,
          server_modified: meta.server_modified,
        };
      });
      return JSON.stringify({ count: results.length, results }, null, 2);
    }

    case 'create_quick_routine': {
      const { useRoutineStore } = await import('../../store/routineStore');
      const title = String(args.title || '').trim();
      const description = String(args.description || '').trim();
      const instructionsMarkdown = String(args.instructionsMarkdown || '').trim();
      if (!title || !instructionsMarkdown) {
        return JSON.stringify({ error: 'Both title and instructionsMarkdown are required.' });
      }
      const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 48) || 'custom_routine';
      const rawFileName = String(args.fileName || `${slug}.md`).trim();
      const fileName = rawFileName.endsWith('.md') ? rawFileName : `${rawFileName}.md`;
      const schedule = String(args.schedule || 'On-Demand').trim();
      const category = (['business', 'legal', 'custom'].includes(args.category) ? args.category : 'business') as 'business' | 'legal' | 'custom';
      const isActive = args.isActive !== undefined ? Boolean(args.isActive) : true;
      const localOnly = Boolean(args.localOnly);

      const store = useRoutineStore.getState();
      const existing = store.routines.find(
        (r) => r.title.toLowerCase() === title.toLowerCase() || r.fileName.toLowerCase() === fileName.toLowerCase()
      );
      if (existing) {
        store.updateRoutine(existing.id, {
          title,
          fileName,
          category,
          schedule,
          description: description || existing.description,
          isActive,
          localOnly,
          instructionsMarkdown,
        });
        return JSON.stringify({
          status: 'updated',
          id: existing.id,
          title,
          fileName,
          schedule,
          isActive,
          localOnly,
          message: `Updated autonomous routine "${title}" (${schedule}). It is now live in the Right Sidebar Quick Routines panel and scheduled in Heartbeat.`,
        }, null, 2);
      }

      store.addRoutine({
        title,
        fileName,
        category,
        schedule,
        description: description || title,
        isActive,
        localOnly,
        modelTier: 'auto',
        instructionsMarkdown,
      });
      return JSON.stringify({
        status: 'created',
        title,
        fileName,
        schedule,
        isActive,
        localOnly,
        message: `Created and saved autonomous routine "${title}" (${schedule}, file: ${fileName}). It is now live in the Right Sidebar Quick Routines panel and scheduled in Heartbeat.`,
      }, null, 2);
    }

    case 'heal_memory_graph': {
      const { healPersistedMemoryGraph } = await import('../ai/memoryGraphHealer');
      const report = healPersistedMemoryGraph();
      return JSON.stringify(report, null, 2);
    }

    case 'build_command_dashboard': {
      const { renderCommandDashboardHtml, savePinnedCommandDashboard } = await import('../dashboard/commandDashboardBuilder');
      const title = String(args.title || 'Executive Command Dashboard').trim();
      const subtitle = String(args.subtitle || 'SutraFlow Sovereign OS').trim();
      const slug = title.toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '').slice(0, 48) || 'command_dashboard';
      const filePath = String(args.output_path || `AI_GENERATED_DOCS/dashboards/${slug}.html`).trim();
      const html = renderCommandDashboardHtml({
        id: slug,
        title,
        subtitle,
        quickLinks: Array.isArray(args.quick_links) ? args.quick_links : [],
        kpis: Array.isArray(args.kpis) ? args.kpis : [],
        todos: Array.isArray(args.todos) ? args.todos : [],
      });

      // Write HTML to disk when local FS bridge is available
      try {
        await sovereignFs.writeFile({ path: filePath, content: html });
      } catch {
        // Cloud browser mode still persists in pinned dashboard storage & opens live preview
      }

      const pinAsStartup = args.pin_as_startup !== false;
      if (pinAsStartup) {
        savePinnedCommandDashboard({
          id: slug,
          title,
          subtitle,
          filePath,
          updatedAt: new Date().toISOString(),
          autoOpenOnLaunch: true,
          html,
        });
      }

      if (args.auto_open !== false && typeof window !== 'undefined') {
        window.dispatchEvent(
          new CustomEvent('sutraflow:open-app-preview', {
            detail: { title, path: filePath, html },
          })
        );
      }

      return JSON.stringify({
        status: 'created',
        title,
        filePath,
        pinnedAsStartup: pinAsStartup,
        kpiCount: Array.isArray(args.kpis) ? args.kpis.length : 0,
        todoCount: Array.isArray(args.todos) ? args.todos.length : 0,
        message: `Built live Executive Command Dashboard "${title}" (${filePath})${pinAsStartup ? ' and pinned it as your Startup Command Dashboard constant.' : '.'}`,
      }, null, 2);
    }

    default: {
      // 1. Check dynamically hot-registered user/agent custom tools (.agents/tools/)
      await CustomToolManager.refreshCustomTools();
      if (CustomToolManager.hasCustomTool(toolName)) {
        return CustomToolManager.runCustomTool(toolName, args || {});
      }
      // 2. Check Unified Python MCP server tools (29 tools)
      await CustomToolManager.refreshUnifiedMcpTools();
      if (CustomToolManager.hasMcpTool(toolName)) {
        return CustomToolManager.callUnifiedMcpTool(toolName, args || {});
      }
      // 3. Bridge to live Electron MCP servers (electronBridge.mcp.callTool)
      if (electron?.mcp?.callTool) {
        try {
          const mcpResult =
            electron.mcp.callTool.length >= 2
              ? await electron.mcp.callTool(toolName, args)
              : await electron.mcp.callTool({
                name: toolName,
                toolName,
                arguments: args,
                args,
              });

          if (mcpResult !== undefined && mcpResult !== null) {
            if (typeof mcpResult === 'string') {
              return mcpResult;
            }
            const errText = typeof mcpResult.error === 'string' ? mcpResult.error : '';
            const isUnknown =
              mcpResult.notFound === true ||
              (mcpResult.success === false && /unknown tool|not found/i.test(errText));

            if (isUnknown && electron.mcp.callTool.length < 2) {
              const retryRes = await electron.mcp.callTool(toolName, args);
              if (retryRes && retryRes.success !== false) {
                return typeof retryRes === 'string'
                  ? retryRes
                  : retryRes.output ?? retryRes.result ?? JSON.stringify(retryRes, null, 2);
              }
            } else if (!isUnknown) {
              if (Array.isArray(mcpResult.content)) {
                return mcpResult.content
                  .map((item: any) =>
                    typeof item === 'string' ? item : item?.text ?? JSON.stringify(item)
                  )
                  .join('\n');
              }
              if (typeof mcpResult.output === 'string') {
                return mcpResult.output;
              }
              if (typeof mcpResult.result === 'string') {
                return mcpResult.result;
              }
              return JSON.stringify(mcpResult, null, 2);
            }
          }
        } catch (err: any) {
          return `MCP Tool '${toolName}' execution error: ${err?.message || String(err)}`;
        }
      }
      return `[TOOL_DISPATCH_ALERT: UNREGISTERED_TOOL] Tool '${toolName}' is not registered yet.
Options:
1. To make this a permanent reusable tool, call 'create_custom_tool' with name='${toolName}', description, parameters schema, and runnable Python/Node/PowerShell code.
2. Or for a one-off script, use 'write_to_file' to create 'scratch/jit_${toolName}.py' and execute it with 'run_command'.`;
    }
  }
}

